-- Montants et messages en FC (au lieu de dollars). À exécuter une fois dans Supabase > SQL Editor.
-- Corrige « Montant non autorisé pour votre niveau » et remplace « $ » par « FC » dans toutes les notifications.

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

create or replace function public.admin_decide_loan(p_loan uuid, p_ok boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare l public.loans;
begin
  perform public.assert_admin();
  update public.loans set status = case when p_ok then 'approuve' else 'refuse' end, decision_note = p_note
  where id = p_loan and status = 'en_attente' returning * into l;
  if l.id is null then raise exception 'Prêt non en attente'; end if;
  insert into public.notifications (user_id, message) values (l.user_id,
    case when p_ok then 'Votre prêt de ' || l.amount || ' FC est accepté. L''argent va être envoyé sur votre Mobile Money.'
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
    l.amount || ' FC envoyés sur votre Mobile Money. À rembourser avant le ' || to_char(l.due_date, 'DD/MM/YYYY') || '.');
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
  insert into public.notifications (user_id, message) values (r.user_id, 'Remboursement de ' || r.amount || ' FC confirmé.');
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
      l.amount || ' FC envoyés sur votre Mobile Money. À rembourser avant le ' || to_char(l.due_date, 'DD/MM/YYYY') || '.');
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
        when 'approuve' then 'Votre prêt de ' || l.amount || ' FC est accepté. L''argent va être envoyé sur votre Mobile Money.'
        when 'refuse' then 'Votre demande de prêt a été refusée. ' || coalesce(p_note, '')
        else 'Votre demande de prêt est de nouveau en cours d''examen.' end);
  end if;
end $$;

notify pgrst, 'reload schema';
