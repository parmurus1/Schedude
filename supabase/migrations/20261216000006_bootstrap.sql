-- =====================================================================
-- 0006 · Bootstrap do usuário: cria perfil e os padrões do briefing
-- Chamado pelo app no primeiro acesso (idempotente).
-- =====================================================================

create or replace function public.bootstrap_user()
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  free_pot uuid;
begin
  if uid is null then
    raise exception 'não autenticado';
  end if;
  if exists (select 1 from public.profiles where user_id = uid) then
    return false;
  end if;

  insert into public.profiles (user_id, age_years, sex, height_cm, training_days, training_weekdays, equipment, pushup_max)
  values (uid, 17, 'masculino', 167, 3, '{1,3,5}', '{}', 15);

  insert into public.notification_settings (user_id) values (uid);

  -- Hábitos iniciais, todos em forma positiva.
  insert into public.habits (user_id, name, icon, required_weekdays, weekend_rest, jokers_per_month, position) values
    (uid, 'Escovar os dentes', 'smile', '{0,1,2,3,4,5,6}', false, 2, 1),
    (uid, 'Arrumar a cama', 'bed', '{0,1,2,3,4,5,6}', true, 2, 2),
    (uid, 'Treino', 'dumbbell', '{1,3,5}', true, 2, 3),
    (uid, 'Leitura', 'book-open', '{0,1,2,3,4,5,6}', false, 4, 4),
    (uid, 'Dormir cedo', 'moon', '{0,1,2,3,4}', true, 3, 5),
    (uid, 'Tomar banho', 'droplets', '{0,1,2,3,4,5,6}', false, 1, 6),
    (uid, 'Comer fruta ou verdura', 'apple', '{0,1,2,3,4,5,6}', false, 3, 7);

  -- Potes (envelopes) com distribuição sugerida = 100%.
  insert into public.fin_pots (user_id, name, kind, alloc_type, alloc_value, position, description)
  values (uid, 'Gastos livres', 'livre', 'percent', 50, 1, 'O que pode gastar sem culpa.')
  returning id into free_pot;
  insert into public.fin_pots (user_id, name, kind, alloc_type, alloc_value, position, description, target_amount) values
    (uid, 'Poupança', 'poupanca', 'percent', 20, 2, 'Reserva para imprevistos.', null),
    (uid, 'Investimento', 'investimento', 'percent', 10, 3, 'Dinheiro que trabalha para você.', null),
    (uid, 'Barra de porta', 'objetivo', 'percent', 20, 4, 'Destrava o treino de costas (puxar) em casa.', 130);
  update public.profiles set free_pot_id = free_pot where user_id = uid;

  insert into public.fin_categories (user_id, name, icon, position) values
    (uid, 'Lanches e comida fora', 'sandwich', 1),
    (uid, 'Transporte', 'bus', 2),
    (uid, 'Lazer e rolês', 'party-popper', 3),
    (uid, 'Jogos e apps', 'gamepad-2', 4),
    (uid, 'Roupas', 'shirt', 5),
    (uid, 'Presentes', 'gift', 6),
    (uid, 'Treino e saúde', 'heart-pulse', 7),
    (uid, 'Escola e cursos', 'graduation-cap', 8),
    (uid, 'Outros', 'tag', 9);

  insert into public.fin_income_sources (user_id, name, amount, rule, day_of_month) values
    (uid, 'Mesada (dia 20)', 200, 'day_of_month', 20),
    (uid, 'Mesada (início do mês)', 150, 'first_business_day', null);

  return true;
end
$$;
