-- Flash Pret : abonnements aux notifications push (PWA).
-- Relançable sans risque. À exécuter dans Supabase → SQL Editor (Run, sans rien sélectionner).
create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;

drop policy if exists "push_lire_own" on public.push_subscriptions;
create policy "push_lire_own" on public.push_subscriptions for select using (auth.uid() = user_id);
drop policy if exists "push_ecrire_own" on public.push_subscriptions;
create policy "push_ecrire_own" on public.push_subscriptions for insert with check (auth.uid() = user_id);
drop policy if exists "push_modifier_own" on public.push_subscriptions;
create policy "push_modifier_own" on public.push_subscriptions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "push_supprimer_own" on public.push_subscriptions;
create policy "push_supprimer_own" on public.push_subscriptions for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
