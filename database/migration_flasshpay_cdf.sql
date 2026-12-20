-- Migration Flash Pret :
-- - Plafonds 100 % en Francs Congolais (8 500 FC – 1 000 000 FC)
-- - Taux interne dégressif à partir de 25 % (25 -> 22 -> 19 -> 16 -> 13 -> 10)
-- - Pénalité de retard : 5 % par jour
-- - Retard > 2 jours : retour au niveau 1
-- - Confirmation idempotente flasshpay (0 FC de frais ajoutés au client)

update public.settings
set interest_rate = 42.86,
    late_fee_rate = 5,
    updated_at = now()
where id = 1;

create or replace function public.level_max(_level int)
returns numeric language sql immutable as $$
  select case least(greatest(_level, 1), 6)
    when 1 then 14000
    when 2 then 35000
    when 3 then 75000
    when 4 then 150000
    when 5 then 400000
    else 1000000
  end;
$$;

create or replace function public.rate_for_level(_level int)
returns numeric language sql immutable as $$
  select case least(greatest(_level, 1), 6)
    when 1 then 42.857142857
    when 2 then 36
    when 3 then 30
    when 4 then 24
    when 5 then 18
    else 12
  end;
$$;

alter table public.repayments
  add column if not exists flashpay_tx_id text;

create or replace function public.confirm_flasshpay_repayment(p_reference text, p_flashpay_id text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  r public.repayments%rowtype;
  l public.loans%rowtype;
  v_days_late int := 0;
begin
  select * into r from public.repayments where reference = p_reference for update;
  if not found then return; end if;
  if r.status = 'confirme' then return; end if; -- idempotent

  update public.repayments
    set status = 'confirme',
        confirmed_at = now(),
        flashpay_tx_id = coalesce(p_flashpay_id, flashpay_tx_id)
    where id = r.id;

  update public.loans
    set amount_paid = amount_paid + r.amount
    where id = r.loan_id
    returning * into l;

  insert into public.transactions (user_id, loan_id, kind, amount, reference)
    values (r.user_id, r.loan_id, 'remboursement', r.amount, coalesce(p_flashpay_id, r.reference));

  insert into public.notifications (user_id, message)
    values (r.user_id, 'Remboursement de ' || round(r.amount) || ' FC confirmé via Mobile Money.');

  if l.amount_paid >= l.total_due + coalesce(l.late_fee_amount, 0) - 1 then
    if l.due_date is not null and now() > l.due_date then
      v_days_late := greatest(0, floor(extract(epoch from (now() - l.due_date)) / 86400)::int);
    end if;

    update public.loans set status = 'rembourse', repaid_at = now() where id = l.id;

    update public.profiles
      set trust_level = case
        when v_days_late > 2 then 1
        when v_days_late > 0 or l.is_late then greatest(1, trust_level - 1)
        else least(6, trust_level + 1)
      end
      where id = l.user_id;
  end if;
end;
$$;
