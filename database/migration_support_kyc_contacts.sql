-- Corrige : table support_messages, table trusted_contacts, colonne facebook, signature submit_verification.
-- À exécuter une fois dans Supabase > SQL Editor.

-- 1. Messages du support (formulaire « Depuis le site »)
create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  auteur_id uuid not null references public.profiles(id) on delete cascade,
  sujet text not null default 'Support',
  message text not null,
  traite boolean not null default false,
  reponse text
);
alter table public.support_messages enable row level security;
drop policy if exists "support_insert_own" on public.support_messages;
create policy "support_insert_own" on public.support_messages for insert to authenticated with check (auth.uid() = auteur_id);
drop policy if exists "support_select_own_or_admin" on public.support_messages;
create policy "support_select_own_or_admin" on public.support_messages for select to authenticated
  using (auth.uid() = auteur_id or public.has_role(auth.uid(), 'admin'));
drop policy if exists "support_update_admin" on public.support_messages;
create policy "support_update_admin" on public.support_messages for update to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- 2. Contacts de référence (étape 1 de la vérification)
create table if not exists public.trusted_contacts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  phone text not null,
  relation text
);
alter table public.trusted_contacts enable row level security;
drop policy if exists "contacts_insert_own" on public.trusted_contacts;
create policy "contacts_insert_own" on public.trusted_contacts for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "contacts_select_own_or_admin" on public.trusted_contacts;
create policy "contacts_select_own_or_admin" on public.trusted_contacts for select to authenticated
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

-- 3. Lien Facebook facultatif + nouvelle signature de submit_verification
alter table public.profiles add column if not exists facebook_url text;
drop function if exists public.submit_verification(text, text, text, text, text);
create or replace function public.submit_verification(
  p_id_type text, p_id_number text, p_doc_path text, p_selfie_path text, p_mm_number text, p_facebook text default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if p_id_type not in ('carte','passeport') or length(trim(p_id_number)) < 4 then raise exception 'Document invalide'; end if;
  if p_doc_path not like auth.uid()::text || '/%' or p_selfie_path not like auth.uid()::text || '/%' then raise exception 'Fichiers invalides'; end if;
  update public.profiles set id_type = p_id_type, id_number = trim(p_id_number), id_doc_path = p_doc_path,
    selfie_path = p_selfie_path, mobile_money_number = trim(p_mm_number), facebook_url = nullif(trim(coalesce(p_facebook,'')), ''),
    verification_status = 'en_attente', verification_note = null
  where id = auth.uid() and verification_status <> 'verifie';
  if exists (select 1 from public.profiles where id_number = trim(p_id_number) and id <> auth.uid()) then
    insert into public.security_events (user_id, kind, detail) values (auth.uid(), 'fausse_identite', 'Numéro de document déjà utilisé : ' || p_id_number);
    update public.profiles set flagged = true where id = auth.uid();
  end if;
end $$;

notify pgrst, 'reload schema';
