-- =====================================================================
-- FLASH PRET — schéma de base de données
-- À coller une seule fois dans Supabase > SQL Editor > New query > Run
-- =====================================================================

-- ---------- Paramètres (taux configurable) ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  interest_rate numeric not null default 25,      -- % du capital
  fee_cdf numeric not null default 560,           -- frais de dossier en FC
  duration_days int not null default 30,          -- durée du prêt
  late_fee_rate numeric not null default 0,       -- % de pénalité de retard (à valider)
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict do nothing;
grant select on public.settings to anon, authenticated;
grant all on public.settings to service_role;
alter table public.settings enable row level security;
drop policy if exists "settings lisibles" on public.settings;
create policy "settings lisibles" on public.settings for select using (true);

-- ---------- Rôles ----------
do $$ begin create type public.app_role as enum ('admin', 'moderator', 'user'); exception when duplicate_object then null; end $$;
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
drop policy if exists "voir ses roles" on public.user_roles;
create policy "voir ses roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- ---------- Profils ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  email text,
  phone text,
  mobile_money_number text,
  trust_level int not null default 1 check (trust_level between 1 and 6),
  verification_status text not null default 'non_soumis'
    check (verification_status in ('non_soumis','en_attente','verifie','rejete')),
  id_type text check (id_type in ('carte','passeport')),
  id_number text,
  id_doc_path text,
  selfie_path text,
  verification_note text,
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
drop policy if exists "voir son profil" on public.profiles;
create policy "voir son profil" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- ---------- Prêts ----------
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric not null,
  interest_rate numeric not null,
  interest_amount numeric not null,
  fee_cdf numeric not null,
  fee_paid boolean not null default false,
  total_due numeric not null,
  amount_paid numeric not null default 0,
  late_fee_amount numeric not null default 0,
  is_late boolean not null default false,
  duration_days int not null,
  status text not null default 'en_attente'
    check (status in ('en_attente','refuse','approuve','decaisse','rembourse')),
  decision_note text,
  payout_reference text,
  requested_at timestamptz not null default now(),
  disbursed_at timestamptz,
  due_date timestamptz,
  repaid_at timestamptz
);
grant select on public.loans to authenticated;
grant all on public.loans to service_role;
alter table public.loans enable row level security;
drop policy if exists "voir ses prets" on public.loans;
create policy "voir ses prets" on public.loans for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- ---------- Remboursements ----------
create table if not exists public.repayments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric not null check (amount > 0),
  reference text not null,
  status text not null default 'en_attente' check (status in ('en_attente','confirme','rejete')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
grant select on public.repayments to authenticated;
grant all on public.repayments to service_role;
alter table public.repayments enable row level security;
drop policy if exists "voir ses remboursements" on public.repayments;
create policy "voir ses remboursements" on public.repayments for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- ---------- Transactions Mobile Money ----------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  loan_id uuid references public.loans(id) on delete set null,
  kind text not null check (kind in ('decaissement','remboursement')),
  amount numeric not null,
  reference text,
  created_at timestamptz not null default now()
);
grant select on public.transactions to authenticated;
grant all on public.transactions to service_role;
alter table public.transactions enable row level security;
drop policy if exists "voir ses transactions" on public.transactions;
create policy "voir ses transactions" on public.transactions for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- ---------- Historique de confiance ----------
create table if not exists public.trust_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  old_level int not null,
  new_level int not null,
  reason text not null,
  created_at timestamptz not null default now()
);
grant select on public.trust_history to authenticated;
grant all on public.trust_history to service_role;
alter table public.trust_history enable row level security;
drop policy if exists "voir son historique" on public.trust_history;
create policy "voir son historique" on public.trust_history for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- ---------- Notifications ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, update on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
drop policy if exists "voir ses notifs" on public.notifications;
create policy "voir ses notifs" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "lire ses notifs" on public.notifications;
create policy "lire ses notifs" on public.notifications for update to authenticated using (user_id = auth.uid());

-- ---------- Sécurité / antifraude ----------
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  kind text not null,
  detail text,
  created_at timestamptz not null default now()
);
grant select on public.security_events to authenticated;
grant all on public.security_events to service_role;
alter table public.security_events enable row level security;
drop policy if exists "admins voient les alertes" on public.security_events;
create policy "admins voient les alertes" on public.security_events for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- ---------- Barème des niveaux ----------
create or replace function public.level_max(_level int) returns numeric language sql immutable as $$
  select case _level when 1 then 5 when 2 then 10 when 3 then 20 when 4 then 50 when 5 then 100 else 200 end::numeric
$$;

-- ---------- Création automatique du profil ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_phone text := new.raw_user_meta_data->>'phone';
begin
  insert into public.profiles (id, first_name, last_name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'first_name',''),
          coalesce(new.raw_user_meta_data->>'last_name',''), new.email, v_phone);
  if v_phone is not null and exists (select 1 from public.profiles where phone = v_phone and id <> new.id) then
    insert into public.security_events (user_id, kind, detail)
    values (new.id, 'compte_multiple', 'Numéro de téléphone déjà utilisé : ' || v_phone);
    update public.profiles set flagged = true where id = new.id;
  end if;
  -- Compte administrateur Flash Pret
  if lower(new.email) = 'sksponsorr@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Actions utilisateur ----------
create or replace function public.submit_verification(p_id_type text, p_id_number text, p_doc_path text, p_selfie_path text, p_mm_number text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if p_id_type not in ('carte','passeport') or length(trim(p_id_number)) < 4 then raise exception 'Document invalide'; end if;
  if p_doc_path not like auth.uid()::text || '/%' or p_selfie_path not like auth.uid()::text || '/%' then raise exception 'Fichiers invalides'; end if;
  update public.profiles set id_type = p_id_type, id_number = trim(p_id_number), id_doc_path = p_doc_path,
    selfie_path = p_selfie_path, mobile_money_number = trim(p_mm_number), verification_status = 'en_attente', verification_note = null
  where id = auth.uid() and verification_status <> 'verifie';
  if exists (select 1 from public.profiles where id_number = trim(p_id_number) and id <> auth.uid()) then
    insert into public.security_events (user_id, kind, detail) values (auth.uid(), 'fausse_identite', 'Numéro de document déjà utilisé : ' || p_id_number);
    update public.profiles set flagged = true where id = auth.uid();
  end if;
end $$;

create or replace function public.request_loan(p_amount numeric) returns uuid
language plpgsql security definer set search_path = public as $$
declare prof public.profiles; s public.settings; v_interest numeric; v_id uuid;
begin
  select * into prof from public.profiles where id = auth.uid();
  if prof.id is null then raise exception 'Non connecté'; end if;
  if prof.verification_status <> 'verifie' then raise exception 'Votre identité doit être vérifiée'; end if;
  if prof.flagged then raise exception 'Compte en cours de contrôle de sécurité'; end if;
  if exists (select 1 from public.loans where user_id = prof.id and status in ('en_attente','approuve','decaisse')) then
    raise exception 'Vous avez déjà un prêt en cours'; end if;
  if p_amount not in (5,10,20,50,100,200) or p_amount > public.level_max(prof.trust_level) then
    raise exception 'Montant non autorisé pour votre niveau'; end if;
  select * into s from public.settings where id = 1;
  v_interest := round(p_amount * s.interest_rate / 100, 2);
  insert into public.loans (user_id, amount, interest_rate, interest_amount, fee_cdf, total_due, duration_days)
  values (prof.id, p_amount, s.interest_rate, v_interest, s.fee_cdf, p_amount + v_interest, s.duration_days)
  returning id into v_id;
  insert into public.notifications (user_id, message) values (prof.id, 'Demande de prêt de ' || p_amount || ' $ reçue. Elle est en cours d''examen.');
  return v_id;
end $$;

create or replace function public.declare_repayment(p_loan uuid, p_amount numeric, p_reference text) returns void
language plpgsql security definer set search_path = public as $$
declare l public.loans; v_pending int;
begin
  select * into l from public.loans where id = p_loan and user_id = auth.uid();
  if l.id is null or l.status <> 'decaisse' then raise exception 'Prêt introuvable ou non actif'; end if;
  if p_amount <= 0 or p_amount > (l.total_due + l.late_fee_amount - l.amount_paid) + 0.001 then raise exception 'Montant invalide'; end if;
  if length(trim(p_reference)) < 4 then raise exception 'Référence Mobile Money requise'; end if;
  select count(*) into v_pending from public.repayments where user_id = auth.uid() and status = 'en_attente';
  if v_pending >= 5 then
    insert into public.security_events (user_id, kind, detail) values (auth.uid(), 'activite_suspecte', 'Trop de remboursements en attente');
    raise exception 'Trop de remboursements en attente de confirmation';
  end if;
  insert into public.repayments (loan_id, user_id, amount, reference) values (p_loan, auth.uid(), p_amount, trim(p_reference));
end $$;

-- ---------- Actions administrateur ----------
create or replace function public.assert_admin() returns void language plpgsql security definer set search_path = public as $$
begin if not public.has_role(auth.uid(), 'admin') then raise exception 'Accès refusé'; end if; end $$;

create or replace function public.admin_review_identity(p_user uuid, p_ok boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.assert_admin();
  update public.profiles set verification_status = case when p_ok then 'verifie' else 'rejete' end, verification_note = p_note where id = p_user;
  insert into public.notifications (user_id, message) values (p_user,
    case when p_ok then 'Votre identité a été vérifiée. Vous pouvez demander un prêt.' else 'Vérification refusée : ' || coalesce(p_note,'documents non conformes') end);
end $$;

create or replace function public.admin_set_flag(p_user uuid, p_flag boolean) returns void
language plpgsql security definer set search_path = public as $$
begin perform public.assert_admin(); update public.profiles set flagged = p_flag where id = p_user; end $$;

create or replace function public.admin_decide_loan(p_loan uuid, p_ok boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare l public.loans;
begin
  perform public.assert_admin();
  update public.loans set status = case when p_ok then 'approuve' else 'refuse' end, decision_note = p_note
  where id = p_loan and status = 'en_attente' returning * into l;
  if l.id is null then raise exception 'Prêt non en attente'; end if;
  insert into public.notifications (user_id, message) values (l.user_id,
    case when p_ok then 'Votre prêt de ' || l.amount || ' $ est accepté. L''argent va être envoyé sur votre Mobile Money.'
    else 'Votre demande de prêt a été refusée. ' || coalesce(p_note,'') end);
end $$;

create or replace function public.admin_disburse(p_loan uuid, p_reference text) returns void
language plpgsql security definer set search_path = public as $$
declare l public.loans;
begin
  perform public.assert_admin();
  update public.loans set status = 'decaisse', disbursed_at = now(), due_date = now() + make_interval(days => duration_days), payout_reference = p_reference
  where id = p_loan and status = 'approuve' returning * into l;
  if l.id is null then raise exception 'Prêt non approuvé'; end if;
  insert into public.transactions (user_id, loan_id, kind, amount, reference) values (l.user_id, l.id, 'decaissement', l.amount, p_reference);
  insert into public.notifications (user_id, message) values (l.user_id,
    l.amount || ' $ envoyés sur votre Mobile Money. À rembourser avant le ' || to_char(l.due_date, 'DD/MM/YYYY') || '.');
end $$;

create or replace function public.admin_confirm_repayment(p_rep uuid, p_ok boolean, p_fee_paid boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r public.repayments; l public.loans; v_old int; v_new int;
begin
  perform public.assert_admin();
  update public.repayments set status = case when p_ok then 'confirme' else 'rejete' end, confirmed_at = now()
  where id = p_rep and status = 'en_attente' returning * into r;
  if r.id is null then raise exception 'Remboursement déjà traité'; end if;
  if not p_ok then
    insert into public.notifications (user_id, message) values (r.user_id, 'Remboursement (réf. ' || r.reference || ') non reçu. Contactez-nous.');
    return;
  end if;
  update public.loans set amount_paid = amount_paid + r.amount, fee_paid = fee_paid or p_fee_paid where id = r.loan_id returning * into l;
  insert into public.transactions (user_id, loan_id, kind, amount, reference) values (r.user_id, r.loan_id, 'remboursement', r.amount, r.reference);
  insert into public.notifications (user_id, message) values (r.user_id, 'Remboursement de ' || r.amount || ' $ confirmé.');
  if l.amount_paid >= l.total_due + l.late_fee_amount - 0.001 then
    update public.loans set status = 'rembourse', repaid_at = now() where id = l.id;
    select trust_level into v_old from public.profiles where id = l.user_id;
    if not l.is_late and now() <= l.due_date then v_new := least(6, v_old + 1); else v_new := greatest(1, v_old - 1); end if;
    update public.profiles set trust_level = v_new where id = l.user_id;
    insert into public.trust_history (user_id, old_level, new_level, reason) values (l.user_id, v_old, v_new,
      case when v_new > v_old then 'Prêt remboursé à temps' when v_new < v_old then 'Prêt remboursé en retard' else 'Prêt remboursé' end);
    insert into public.notifications (user_id, message) values (l.user_id, 'Prêt soldé ! Votre niveau de confiance est maintenant ' || v_new || '.');
  end if;
end $$;

create or replace function public.admin_apply_late_fees() returns int
language plpgsql security definer set search_path = public as $$
declare s public.settings; v_count int;
begin
  perform public.assert_admin();
  select * into s from public.settings where id = 1;
  with upd as (
    update public.loans set is_late = true, late_fee_amount = round(amount * s.late_fee_rate / 100, 2)
    where status = 'decaisse' and due_date < now() and not is_late returning user_id
  ) insert into public.notifications (user_id, message) select user_id, 'Votre prêt est en retard. Merci de rembourser rapidement.' from upd;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

create or replace function public.admin_update_settings(p_rate numeric, p_fee numeric, p_days int, p_late numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.assert_admin();
  if p_rate < 0 or p_rate > 100 or p_fee < 0 or p_days < 1 or p_late < 0 then raise exception 'Valeurs invalides'; end if;
  update public.settings set interest_rate = p_rate, fee_cdf = p_fee, duration_days = p_days, late_fee_rate = p_late, updated_at = now() where id = 1;
end $$;

-- ---------- Stockage des documents d'identité (privé) ----------
insert into storage.buckets (id, name, public) values ('identite', 'identite', false) on conflict do nothing;
drop policy if exists "envoyer ses documents" on storage.objects;
create policy "envoyer ses documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'identite' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "voir ses documents" on storage.objects;
create policy "voir ses documents" on storage.objects for select to authenticated
  using (bucket_id = 'identite' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_role(auth.uid(), 'admin')));

-- ---------- Changer librement le statut d'un prêt (bureau admin) ----------
create or replace function public.admin_set_loan_status(p_loan uuid, p_status text, p_note text, p_reference text)
returns void language plpgsql security definer set search_path = public as $$
declare l public.loans; v_old int; v_new int;
begin
  perform public.assert_admin();
  if p_status not in ('en_attente','refuse','approuve','decaisse','rembourse') then raise exception 'Statut invalide'; end if;
  select * into l from public.loans where id = p_loan for update;
  if l.id is null then raise exception 'Prêt introuvable'; end if;
  if l.status = p_status then return; end if;

  if p_status = 'decaisse' then
    update public.loans set status = 'decaisse',
      disbursed_at = coalesce(disbursed_at, now()),
      due_date = coalesce(due_date, now() + make_interval(days => duration_days)),
      payout_reference = coalesce(nullif(trim(p_reference), ''), payout_reference),
      decision_note = coalesce(p_note, decision_note)
    where id = p_loan returning * into l;
    if not exists (select 1 from public.transactions where loan_id = l.id and kind = 'decaissement') then
      insert into public.transactions (user_id, loan_id, kind, amount, reference) values (l.user_id, l.id, 'decaissement', l.amount, l.payout_reference);
    end if;
    insert into public.notifications (user_id, message) values (l.user_id,
      l.amount || ' $ envoyés sur votre Mobile Money. À rembourser avant le ' || to_char(l.due_date, 'DD/MM/YYYY') || '.');
  elsif p_status = 'rembourse' then
    update public.loans set status = 'rembourse', repaid_at = now(), fee_paid = true,
      amount_paid = greatest(amount_paid, total_due + late_fee_amount), decision_note = coalesce(p_note, decision_note)
    where id = p_loan returning * into l;
    select trust_level into v_old from public.profiles where id = l.user_id;
    if not l.is_late and (l.due_date is null or now() <= l.due_date) then v_new := least(6, v_old + 1); else v_new := greatest(1, v_old - 1); end if;
    update public.profiles set trust_level = v_new where id = l.user_id;
    insert into public.trust_history (user_id, old_level, new_level, reason) values (l.user_id, v_old, v_new,
      case when v_new > v_old then 'Prêt remboursé à temps' when v_new < v_old then 'Prêt remboursé en retard' else 'Prêt remboursé' end);
    insert into public.notifications (user_id, message) values (l.user_id, 'Prêt soldé ! Votre niveau de confiance est maintenant ' || v_new || '.');
  else
    update public.loans set status = p_status, decision_note = coalesce(p_note, decision_note) where id = p_loan returning * into l;
    insert into public.notifications (user_id, message) values (l.user_id,
      case p_status
        when 'approuve' then 'Votre prêt de ' || l.amount || ' $ est accepté. L''argent va être envoyé sur votre Mobile Money.'
        when 'refuse' then 'Votre demande de prêt a été refusée. ' || coalesce(p_note, '')
        else 'Votre demande de prêt est de nouveau en cours d''examen.' end);
  end if;
end $$;

-- ---------- Comptes créés avant l'installation : création des profils manquants ----------
insert into public.profiles (id, first_name, last_name, email, phone)
select u.id, coalesce(u.raw_user_meta_data->>'first_name',''), coalesce(u.raw_user_meta_data->>'last_name',''),
       u.email, u.raw_user_meta_data->>'phone'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- ---------- Administrateur Flash Pret ----------
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where lower(email) = 'sksponsorr@gmail.com'
on conflict do nothing;

-- ---------- SMS et numéro de versement (= migration_sms_et_numeros.sql) ----------
alter table public.profiles add column if not exists mm_numbers text[];
-- 1. Numéro qui doit recevoir l'argent, choisi par le client et figé sur la demande.
alter table public.loans add column if not exists payout_number text;

create or replace function public.demander_pret(p_amount numeric, p_numero text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_num text := regexp_replace(regexp_replace(regexp_replace(regexp_replace(coalesce(p_numero, ''), '\D', '', 'g'), '^00', ''), '^243', ''), '^0', '');
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if v_num !~ '^[89][0-9]{8}$' then raise exception 'Numéro Mobile Money invalide'; end if;
  v_id := public.request_loan(p_amount); -- toutes les règles du prêt restent dans request_loan
  update public.loans set payout_number = '+243' || v_num where id = v_id and user_id = auth.uid();
  return v_id;
end $$;
revoke execute on function public.demander_pret(numeric, text) from public, anon;
grant execute on function public.demander_pret(numeric, text) to authenticated;

-- 2. Les numéros ajoutés pour REMBOURSER ne remplacent plus le numéro principal de versement.
create or replace function public.set_profile_mm_numbers(p_numbers text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if coalesce(array_length(p_numbers, 1), 0) > 3 then raise exception 'Trois numéros maximum'; end if;
  update public.profiles
    set mm_numbers = nullif(p_numbers, '{}'),
        mobile_money_number = coalesce(nullif(trim(mobile_money_number), ''), p_numbers[1])
    where id = auth.uid();
end $$;

-- 3. Journal des SMS. La clé unique empêche d'envoyer deux fois le même SMS.
create table if not exists public.sms_envois (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  cle text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  loan_id uuid references public.loans(id) on delete set null,
  type text not null check (type in ('versement','rappel','retard')),
  telephone text not null,
  message text not null,
  statut text not null default 'en_cours' check (statut in ('en_cours','envoye','refuse','inconnu')),
  detail text
);
create index if not exists sms_envois_date on public.sms_envois (created_at desc);
alter table public.sms_envois enable row level security;
revoke all on public.sms_envois from anon, authenticated;
grant select on public.sms_envois to authenticated;
grant all on public.sms_envois to service_role;
drop policy if exists "sms_lire_admin" on public.sms_envois;
create policy "sms_lire_admin" on public.sms_envois for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- ---------- Pénalités, rappels, contrat (= migration_penalites_contrat.sql) ----------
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
