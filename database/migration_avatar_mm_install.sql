-- Photo de profil, nom via fonction, jusqu'à 3 numéros Mobile Money, nouvelle signature de submit_verification.
-- À exécuter une fois dans Supabase > SQL Editor.

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists mm_numbers text[];

-- Bucket public pour les photos de profil (lecture publique, écriture dans son dossier)
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
drop policy if exists "envoyer son avatar" on storage.objects;
create policy "envoyer son avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "supprimer son avatar" on storage.objects;
create policy "supprimer son avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create or replace function public.set_profile_avatar(p_url text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if p_url not like '%/avatars/' || auth.uid()::text || '/%' then raise exception 'Fichier invalide'; end if;
  update public.profiles set avatar_url = p_url where id = auth.uid();
end $$;

create or replace function public.set_profile_name(p_first text, p_last text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if length(trim(coalesce(p_first, ''))) < 1 then raise exception 'Prénom obligatoire'; end if;
  update public.profiles set first_name = trim(p_first), last_name = trim(coalesce(p_last, '')) where id = auth.uid();
end $$;

drop function if exists public.submit_verification(text, text, text, text, text);
drop function if exists public.submit_verification(text, text, text, text, text, text);
create or replace function public.submit_verification(
  p_id_type text, p_id_number text, p_doc_path text, p_selfie_path text, p_mm_number text,
  p_facebook text default null, p_mm_numbers text[] default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if p_id_type not in ('carte','passeport') then raise exception 'Document invalide'; end if;
  if p_id_type = 'passeport' and length(trim(coalesce(p_id_number,''))) < 4 then raise exception 'Numéro de passeport obligatoire'; end if;
  if p_doc_path not like auth.uid()::text || '/%' or p_selfie_path not like auth.uid()::text || '/%' then raise exception 'Fichiers invalides'; end if;
  update public.profiles set id_type = p_id_type, id_number = nullif(trim(coalesce(p_id_number,'')), ''),
    id_doc_path = p_doc_path, selfie_path = p_selfie_path, mobile_money_number = trim(p_mm_number),
    mm_numbers = coalesce(p_mm_numbers, array[trim(p_mm_number)]),
    facebook_url = nullif(trim(coalesce(p_facebook,'')), ''),
    verification_status = 'en_attente', verification_note = null
  where id = auth.uid() and verification_status <> 'verifie';
  if exists (select 1 from public.profiles where id_number = trim(p_id_number) and id <> auth.uid()) then
    insert into public.security_events (user_id, kind, detail) values (auth.uid(), 'fausse_identite', 'Numéro de document déjà utilisé : ' || p_id_number);
    update public.profiles set flagged = true where id = auth.uid();
  end if;
end $$;

notify pgrst, 'reload schema';
