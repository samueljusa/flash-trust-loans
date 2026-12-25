-- Flash Pret : SMS (versement, rappels, retards) et numéro de versement précis sur chaque demande.
-- Relançable sans risque. À exécuter dans Supabase > SQL Editor AVANT de mettre le site à jour.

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

notify pgrst, 'reload schema';
