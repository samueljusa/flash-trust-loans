-- Flash Pret : pénalité de retard ajoutée chaque jour, rappels déclenchés par les visites du site (sans tâche planifiée),
-- contrat signé enregistré avec le prêt, et numéro de versement corrigible par l'administrateur.
-- Relançable sans risque. À exécuter dans Supabase > SQL Editor AVANT de mettre le site à jour.

-- 1. Dernier jour déjà compté dans la pénalité.
alter table public.loans add column if not exists penalite_jour date;
-- Pénalité (%/jour) acceptée dans le contrat. Vide sur les anciens prêts : on prend alors le réglage actuel.
alter table public.loans add column if not exists late_fee_rate numeric;
-- Prêts déjà en retard aujourd'hui : on compte à partir de demain, sans rattraper les jours passés.
update public.loans set penalite_jour = (now() at time zone 'Africa/Kinshasa')::date
where status = 'decaisse' and penalite_jour is null
  and (due_date at time zone 'Africa/Kinshasa')::date < (now() at time zone 'Africa/Kinshasa')::date
  and not exists (select 1 from pg_proc where proname = 'maj_penalites' and pronamespace = 'public'::regnamespace);

-- Ajoute les jours de retard pas encore comptés (jours du calendrier de Kinshasa). Chaque jour n'est compté qu'une fois.
create or replace function public.maj_penalites(p_user uuid default null) returns int
language plpgsql security definer set search_path = public as $$
declare v_jour date := (now() at time zone 'Africa/Kinshasa')::date; v_taux numeric; v_nb int;
begin
  select late_fee_rate into v_taux from public.settings where id = 1;
  with cible as (
    select l.id, l.user_id, l.is_late as deja,
      v_jour - greatest((l.due_date at time zone 'Africa/Kinshasa')::date, coalesce(l.penalite_jour, '-infinity'::date)) as jours
    from public.loans l
    where l.status = 'decaisse' and (p_user is null or l.user_id = p_user)
      and (l.due_date at time zone 'Africa/Kinshasa')::date < v_jour
      and (l.penalite_jour is null or l.penalite_jour < v_jour)
      and l.total_due + l.late_fee_amount + (case when l.fee_paid then 0 else l.fee_cdf end) - l.amount_paid > 1
      -- Un paiement vient d'être lancé : on attend sa réponse. Si rien n'arrive, les jours sont rattrapés.
      and not exists (select 1 from public.repayments r where r.loan_id = l.id and r.status = 'en_attente' and r.created_at > now() - interval '24 hours')
    for update of l
  ), maj as (
    update public.loans l
      set late_fee_amount = l.late_fee_amount + round(l.amount * coalesce(l.late_fee_rate, v_taux, 0) / 100 * c.jours),
          is_late = true, penalite_jour = v_jour
    from cible c where l.id = c.id
    returning l.user_id, c.deja
  ), avis as (
    insert into public.notifications (user_id, message)
    select user_id, 'Votre prêt est en retard. Une pénalité s''ajoute chaque jour : merci de rembourser rapidement.' from maj where not deja
  )
  select count(*) into v_nb from maj;
  return v_nb;
end $$;
revoke execute on function public.maj_penalites(uuid) from public, anon, authenticated;
grant execute on function public.maj_penalites(uuid) to service_role;

-- Le client met à jour ses propres prêts seulement, avant d'afficher ce qu'il doit.
create or replace function public.mes_penalites() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  perform public.maj_penalites(auth.uid());
end $$;
revoke execute on function public.mes_penalites() from public, anon;
grant execute on function public.mes_penalites() to authenticated;

create or replace function public.admin_apply_late_fees() returns int
language plpgsql security definer set search_path = public as $$
begin
  perform public.assert_admin();
  return public.maj_penalites(null);
end $$;

-- 2. Rappels sans tâche planifiée : une visite du site les lance, au plus une fois par heure, de 8 h à 20 h à Kinshasa.
create table if not exists public.taches (
  nom text primary key,
  dernier timestamptz not null default '-infinity'
);
alter table public.taches enable row level security;
revoke all on public.taches from anon, authenticated;
grant all on public.taches to service_role;
insert into public.taches (nom) values ('rappels') on conflict do nothing;

-- Rend 'jour' au premier passage de la journée, 'heure' aux suivants, null s'il n'y a rien à faire.
create or replace function public.reserver_rappels() returns text
language plpgsql security definer set search_path = public as $$
declare v_avant timestamptz; v_ici timestamp := now() at time zone 'Africa/Kinshasa';
begin
  if extract(hour from v_ici) not between 8 and 19 then return null; end if;
  select dernier into v_avant from public.taches where nom = 'rappels' for update;
  if not found or v_avant > now() - interval '55 minutes' then return null; end if;
  update public.taches set dernier = now() where nom = 'rappels';
  return case when (v_avant at time zone 'Africa/Kinshasa') < date_trunc('day', v_ici) then 'jour' else 'heure' end;
end $$;
revoke execute on function public.reserver_rappels() from public, anon, authenticated;
grant execute on function public.reserver_rappels() to service_role;

-- 3. Contrat accepté et signature, enregistrés avec la demande.
alter table public.loans add column if not exists contrat_version text;
alter table public.loans add column if not exists contrat_accepte_le timestamptz;
alter table public.loans add column if not exists signature_path text;

-- Numéro RDC sous la forme +243XXXXXXXXX, ou erreur.
create or replace function public.numero_rdc(p text) returns text language plpgsql immutable as $$
declare v text := regexp_replace(regexp_replace(regexp_replace(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '^00', ''), '^243', ''), '^0', '');
begin
  if v !~ '^[89][0-9]{8}$' then raise exception 'Numéro Mobile Money invalide'; end if;
  return '+243' || v;
end $$;

drop function if exists public.demander_pret(numeric, text);
create or replace function public.demander_pret(p_amount numeric, p_numero text, p_contrat text default null, p_signature text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_num text := public.numero_rdc(p_numero);
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if p_signature is not null and p_signature not like auth.uid()::text || '/signature-%' then raise exception 'Signature invalide'; end if;
  v_id := public.request_loan(p_amount); -- toutes les règles du prêt restent dans request_loan
  update public.loans set payout_number = v_num, contrat_version = left(p_contrat, 40), signature_path = p_signature,
    contrat_accepte_le = case when p_contrat is not null then now() end,
    late_fee_rate = (select s.late_fee_rate from public.settings s where s.id = 1)
  where id = v_id and user_id = auth.uid();
  return v_id;
end $$;
revoke execute on function public.demander_pret(numeric, text, text, text) from public, anon;
grant execute on function public.demander_pret(numeric, text, text, text) to authenticated;

-- 4. L'administrateur enregistre le bon numéro, tant que l'argent n'est pas envoyé.
create or replace function public.admin_set_payout_number(p_loan uuid, p_numero text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.assert_admin();
  update public.loans set payout_number = public.numero_rdc(p_numero) where id = p_loan and status in ('en_attente', 'approuve');
  if not found then raise exception 'L''argent est déjà envoyé ou la demande est fermée'; end if;
end $$;
revoke execute on function public.admin_set_payout_number(uuid, text) from public, anon;
grant execute on function public.admin_set_payout_number(uuid, text) to authenticated;

notify pgrst, 'reload schema';
