-- =====================================================================
-- 0002 · Núcleo: perfil, Hoje (3 vitórias), tarefas, calendário,
--        hábitos (constância) e diário
-- =====================================================================

-- ---------- Perfil e preferências ----------
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text,
  birth_date date,
  age_years smallint check (age_years between 10 and 100),
  sex text check (sex in ('masculino', 'feminino')),
  height_cm numeric(5, 1) check (height_cm between 100 and 250),
  -- Atividade fora do treino (fator Mifflin-St Jeor): sedentario|leve|moderado|ativo|muito_ativo
  activity_level text not null default 'leve'
    check (activity_level in ('sedentario', 'leve', 'moderado', 'ativo', 'muito_ativo')),
  training_level text not null default 'iniciante'
    check (training_level in ('iniciante', 'intermediario', 'avancado')),
  training_days smallint not null default 3 check (training_days between 2 and 6),
  -- Dias da semana preferidos para treino (0=dom … 6=sáb)
  training_weekdays smallint[] not null default '{1,3,5}',
  -- nenhum | barra_porta | paralelas | elasticos | halteres | mochila
  equipment text[] not null default '{}',
  -- Recomposição: superávit leve (kcal acima do TDEE). Piso: -300.
  calorie_offset smallint not null default 150 check (calorie_offset between -300 and 500),
  protein_g_per_kg numeric(3, 1) not null default 1.8 check (protein_g_per_kg between 1.2 and 2.2),
  pushup_max smallint,
  onboarded_at timestamptz,
  free_pot_id uuid, -- pote de "gastos livres" (preenchido no bootstrap)
  ai_provider text not null default 'none' check (ai_provider in ('none', 'gemini', 'anthropic', 'openai')),
  ai_model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
select public.apply_owner_rls('public.profiles');

-- ---------- Hoje: 3 vitórias do dia ----------
create table public.daily_wins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  position smallint not null check (position between 1 and 3),
  text text not null default '' check (char_length(text) <= 200),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, date, position)
);
select public.apply_owner_rls('public.daily_wins');

-- ---------- Tarefas ----------
create table public.task_recurrences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  notes text,
  priority smallint not null default 2 check (priority between 1 and 3), -- 1 alta, 2 média, 3 baixa
  due_time time,
  kind text not null check (kind in ('daily', 'weekdays', 'weekly', 'monthly')),
  weekdays smallint[] not null default '{}', -- para weekly (0=dom … 6=sáb)
  month_day smallint check (month_day between 1 and 31), -- para monthly
  start_date date not null,
  end_date date,
  generated_until date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'weekly' or cardinality(weekdays) > 0),
  check (kind <> 'monthly' or month_day is not null)
);
select public.apply_owner_rls('public.task_recurrences');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  notes text,
  priority smallint not null default 2 check (priority between 1 and 3),
  due_date date,
  due_time time,
  status text not null default 'open' check (status in ('open', 'done')),
  completed_at timestamptz,
  recurrence_id uuid references public.task_recurrences (id) on delete set null,
  recurrence_date date,
  -- Time-blocking leve (opcional): bloco no calendário
  block_start timestamptz,
  block_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (recurrence_id, recurrence_date),
  check (block_end is null or block_start is null or block_end > block_start)
);
create index tasks_user_due on public.tasks (user_id, due_date);
create index tasks_user_status on public.tasks (user_id, status);
create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();
select public.apply_owner_rls('public.tasks');

-- Gera instâncias das recorrências até p_until (idempotente).
create or replace function public.generate_task_instances(p_today date, p_until date)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r record;
  d date;
  last_d date;
  dim int;
  inserted int := 0;
  c int;
begin
  for r in
    select * from public.task_recurrences
    where user_id = (select auth.uid()) and active
  loop
    -- Nunca gera retroativo antes de hoje (evita pilha de "atrasadas" de recorrentes).
    d := greatest(r.start_date, coalesce(r.generated_until + 1, r.start_date), p_today);
    last_d := least(p_until, coalesce(r.end_date, p_until));
    while d <= last_d loop
      dim := extract(day from (date_trunc('month', d) + interval '1 month - 1 day'))::int;
      if r.kind = 'daily'
         or (r.kind = 'weekdays' and extract(isodow from d) between 1 and 5)
         or (r.kind = 'weekly' and extract(dow from d)::smallint = any (r.weekdays))
         or (r.kind = 'monthly' and extract(day from d)::int = least(r.month_day, dim))
      then
        insert into public.tasks (user_id, title, notes, priority, due_date, due_time, recurrence_id, recurrence_date)
        values (r.user_id, r.title, r.notes, r.priority, d, r.due_time, r.id, d)
        on conflict (recurrence_id, recurrence_date) do nothing;
        get diagnostics c = row_count;
        inserted := inserted + c;
      end if;
      d := d + 1;
    end loop;
    update public.task_recurrences
      set generated_until = greatest(coalesce(generated_until, p_until), p_until)
      where id = r.id;
  end loop;
  return inserted;
end
$$;

-- ---------- Calendário ----------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  notes text,
  location text,
  all_day boolean not null default false,
  start_at timestamptz not null,
  end_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (end_at >= start_at)
);
create index events_user_start on public.events (user_id, start_at);
select public.apply_owner_rls('public.events');

-- ---------- Constância: hábitos ----------
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Sempre em forma positiva ("comi fruta ou verdura hoje"), nunca "não fazer X".
  name text not null check (char_length(name) between 1 and 80),
  icon text not null default 'check',
  -- Dias em que o hábito conta (0=dom … 6=sáb). Fora deles = folga, não quebra streak.
  required_weekdays smallint[] not null default '{0,1,2,3,4,5,6}',
  -- Folga automática no fim de semana (sáb/dom não quebram o streak).
  weekend_rest boolean not null default false,
  -- Coringas por mês: dias perdidos que não quebram o streak.
  jokers_per_month smallint not null default 2 check (jokers_per_month between 0 and 10),
  reminder_time time,
  position smallint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
select public.apply_owner_rls('public.habits');

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  date date not null,
  -- done = feito; joker = coringa usado (dia protegido)
  status text not null default 'done' check (status in ('done', 'joker')),
  created_at timestamptz not null default now(),
  unique (habit_id, date)
);
create index habit_logs_user_date on public.habit_logs (user_id, date);
select public.apply_owner_rls('public.habit_logs');

-- ---------- Diário ----------
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  text text not null default '',
  mood smallint check (mood between 1 and 5),
  energy smallint check (energy between 1 and 5),
  sleep_hours numeric(3, 1) check (sleep_hours between 0 and 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);
create trigger journal_touch before update on public.journal_entries
  for each row execute function public.touch_updated_at();
select public.apply_owner_rls('public.journal_entries');
