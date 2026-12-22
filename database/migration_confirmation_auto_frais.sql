-- Confirmation automatique d'un paiement (webhook FlashPay) qui tient compte des frais de dossier.
-- À exécuter dans Supabase > SQL Editor, après migration_flasshpay_cdf.sql.
create or replace function public.confirm_flasshpay_repayment(p_reference text, p_flashpay_id text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  r public.repayments%rowtype;
  l public.loans%rowtype;
  v_days_late int := 0;
  v_reste numeric;
begin
  select * into r from public.repayments where reference = p_reference for update;
  if not found then return; end if;
  if r.status = 'confirme' then return; end if; -- idempotent

  update public.repayments
    set status = 'confirme', confirmed_at = now(),
        flashpay_tx_id = coalesce(p_flashpay_id, flashpay_tx_id)
    where id = r.id;

  update public.loans set amount_paid = amount_paid + r.amount where id = r.loan_id returning * into l;

  insert into public.transactions (user_id, loan_id, kind, amount, reference)
    values (r.user_id, r.loan_id, 'remboursement', r.amount, coalesce(p_flashpay_id, r.reference));
  insert into public.notifications (user_id, message)
    values (r.user_id, 'Remboursement de ' || round(r.amount) || ' FC confirmé via Mobile Money.');

  -- Solde restant : capital + intérêts + pénalités + frais de dossier tant qu'ils ne sont pas payés.
  v_reste := l.total_due + coalesce(l.late_fee_amount, 0)
             + (case when l.fee_paid then 0 else l.fee_cdf end) - l.amount_paid;

  if v_reste <= 1 then
    if l.due_date is not null and now() > l.due_date then
      v_days_late := greatest(0, floor(extract(epoch from (now() - l.due_date)) / 86400)::int);
    end if;

    update public.loans set status = 'rembourse', repaid_at = now(), fee_paid = true where id = l.id;

    update public.profiles
      set trust_level = case
        when v_days_late > 2 then 1
        when v_days_late > 0 or l.is_late then greatest(1, trust_level - 1)
        else least(6, trust_level + 1)
      end
      where id = l.user_id;
    insert into public.notifications (user_id, message)
      values (l.user_id, 'Prêt soldé ! Merci pour votre remboursement.');
  end if;
end;
$$;

notify pgrst, 'reload schema';
