-- Montants et plafonds en FC (au lieu de dollars). À exécuter une fois dans Supabase > SQL Editor.
-- Corrige « Montant non autorisé pour votre niveau ».

create or replace function public.level_max(_level int) returns numeric language sql immutable as $$
  select case _level when 1 then 14000 when 2 then 35000 when 3 then 75000 when 4 then 150000 when 5 then 400000 else 1000000 end::numeric
$$;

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
  if p_amount not in (5000,7000,8000,9000,10000,11000,14000,35000,75000,150000,400000,1000000)
     or p_amount > public.level_max(prof.trust_level) then
    raise exception 'Montant non autorisé pour votre niveau'; end if;
  select * into s from public.settings where id = 1;
  v_interest := round(p_amount * s.interest_rate / 100, 2);
  insert into public.loans (user_id, amount, interest_rate, interest_amount, fee_cdf, total_due, duration_days)
  values (prof.id, p_amount, s.interest_rate, v_interest, s.fee_cdf, p_amount + v_interest, s.duration_days)
  returning id into v_id;
  insert into public.notifications (user_id, message) values (prof.id, 'Demande de prêt de ' || p_amount || ' FC reçue. Elle est en cours d''examen.');
  return v_id;
end $$;

notify pgrst, 'reload schema';
