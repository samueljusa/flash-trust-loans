-- Flash Pret : vérification de l'adresse e-mail à l'inscription (code à 6 chiffres).
-- Relançable sans risque. À exécuter dans Supabase → SQL Editor (Run, sans rien sélectionner).
alter table public.profiles add column if not exists email_verifie boolean not null default false;
-- Les comptes déjà créés sont considérés comme vérifiés.
update public.profiles set email_verifie = true where email_verifie = false and created_at < now();

create table if not exists public.codes_email (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code_hash text not null,
  expire_at timestamptz not null,
  essais integer not null default 0
);
alter table public.codes_email enable row level security;
-- Aucune politique : seule la clé serveur lit et écrit cette table.
