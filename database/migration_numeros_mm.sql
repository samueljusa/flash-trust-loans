-- Jusqu'à 3 numéros Mobile Money enregistrés par le client. À exécuter dans Supabase > SQL Editor.
create or replace function public.set_profile_mm_numbers(p_numbers text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if coalesce(array_length(p_numbers, 1), 0) > 3 then raise exception 'Trois numéros maximum'; end if;
  update public.profiles
    set mm_numbers = nullif(p_numbers, '{}'),
        mobile_money_number = p_numbers[1]
    where id = auth.uid();
end $$;

notify pgrst, 'reload schema';
