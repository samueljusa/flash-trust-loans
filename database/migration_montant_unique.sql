-- Un seul montant proposé par personne (selon son niveau et son score). À exécuter dans Supabase > SQL Editor.
-- Les listes doivent rester identiques à OFFER_POOLS dans src/lib/loan.ts.

create or replace function public.profile_score(prof public.profiles) returns int
language sql immutable as $$
  select (case when prof.email is not null then 1 else 0 end)
       + (case when prof.phone is not null then 1 else 0 end)
       + (case when prof.mobile_money_number is not null then 1 else 0 end)
       + (case when prof.verification_status = 'verifie' then 2 else 0 end)
$$;

create or replace function public.offered_amount(p_level int, p_score int) returns numeric
language plpgsql immutable as $$
declare pool numeric[]; n int; idx int; lvl int := least(greatest(p_level, 1), 6);
begin
  pool := case lvl
    when 1 then array[5000,7000,8000,9000,10000,11000,14000]
    when 2 then array[17500,20000,25000,30000,35000]
    when 3 then array[40000,50000,60000,75000]
    when 4 then array[80000,100000,125000,150000]
    when 5 then array[200000,250000,300000,400000]
    else array[500000,750000,1000000] end;
  n := array_length(pool, 1);
  idx := least(n - 1, floor(least(greatest(p_score, 0), 5) * (n - 1) / 5.0)::int);
  return pool[idx + 1];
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
  if p_amount <> public.offered_amount(prof.trust_level, public.profile_score(prof)) then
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
