-- =====================================================================
-- 0004 · Físico: biblioteca de exercícios, plano de treino, sessões,
--        medidas corporais, banco de alimentos (TACO + próprios),
--        pratos salvos e diário alimentar
-- =====================================================================

-- ---------- Biblioteca de exercícios (global, só leitura) ----------
create table public.exercises (
  slug text primary key,
  name text not null,
  -- Linha de progressão: exercícios do mesmo grupo, em ordem de dificuldade (level)
  group_slug text not null,
  level smallint not null,
  pattern text not null check (pattern in ('empurrar', 'puxar', 'pernas', 'core', 'aquecimento', 'desaquecimento')),
  unit text not null default 'reps' check (unit in ('reps', 'seconds')),
  unilateral boolean not null default false,
  -- Equipamento necessário (null = nenhum)
  equipment text,
  cues text not null default '',
  unique (group_slug, level, equipment)
);
alter table public.exercises enable row level security;
create policy "todos leem exercícios" on public.exercises for select to authenticated using (true);

-- ---------- Plano de treino ----------
create table public.training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  phase smallint not null default 1,
  days_per_week smallint not null default 3 check (days_per_week between 2 and 6),
  weekdays smallint[] not null default '{1,3,5}',
  active boolean not null default true,
  started_on date not null,
  next_day_label text not null default 'A',
  created_at timestamptz not null default now()
);
create unique index training_plans_one_active on public.training_plans (user_id) where active;
select public.apply_owner_rls('public.training_plans');

create table public.plan_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id uuid not null references public.training_plans (id) on delete cascade,
  day_label text not null, -- 'A' | 'B' | 'C' | 'D'
  position smallint not null,
  group_slug text not null,
  exercise_slug text not null references public.exercises (slug),
  sets smallint not null check (sets between 1 and 6),
  target_min smallint not null check (target_min > 0), -- reps ou segundos
  target_max smallint not null check (target_max >= target_min),
  rest_seconds smallint not null default 75,
  -- Progressão: data desde quando bate o topo em todas as séries (null = ainda não)
  top_since date,
  last_change text,
  last_change_at date,
  created_at timestamptz not null default now()
);
create index plan_exercises_plan on public.plan_exercises (plan_id, day_label, position);
select public.apply_owner_rls('public.plan_exercises');

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id uuid references public.training_plans (id) on delete set null,
  date date not null,
  day_label text,
  duration_min smallint check (duration_min between 0 and 300),
  rpe smallint check (rpe between 1 and 10),
  energy smallint check (energy between 1 and 5),
  notes text,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
create index workout_sessions_user_date on public.workout_sessions (user_id, date);
select public.apply_owner_rls('public.workout_sessions');

create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_slug text not null references public.exercises (slug),
  set_number smallint not null,
  reps smallint check (reps between 0 and 500),
  seconds smallint check (seconds between 0 and 3600),
  rpe smallint check (rpe between 1 and 10),
  notes text,
  created_at timestamptz not null default now()
);
create index workout_sets_user_ex on public.workout_sets (user_id, exercise_slug);
select public.apply_owner_rls('public.workout_sets');

-- ---------- Medidas corporais (tudo opcional; peso nunca é obrigatório) ----------
create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  weight_kg numeric(5, 1) check (weight_kg between 25 and 250),
  waist_cm numeric(5, 1),
  chest_cm numeric(5, 1),
  arm_cm numeric(5, 1),
  thigh_cm numeric(5, 1),
  notes text,
  photo_path text, -- Storage: progress-photos/<user_id>/...
  created_at timestamptz not null default now(),
  unique (user_id, date)
);
select public.apply_owner_rls('public.body_measurements');

-- ---------- Banco de alimentos: TACO (global, só leitura) ----------
create table public.foods (
  id integer primary key,
  source text not null default 'taco',
  name text not null,
  category text not null,
  kcal numeric(7, 2),
  protein_g numeric(6, 2),
  carbs_g numeric(6, 2),
  fat_g numeric(6, 2),
  fiber_g numeric(6, 2),
  sodium_mg numeric(8, 2),
  name_search text generated always as (public.search_norm(name)) stored
);
create index foods_name_trgm on public.foods using gin (name_search extensions.gin_trgm_ops);
alter table public.foods enable row level security;
create policy "todos leem alimentos" on public.foods for select to authenticated using (true);

-- ---------- Alimentos próprios (manuais e Open Food Facts) ----------
create table public.user_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  brand text,
  barcode text,
  source text not null default 'manual' check (source in ('manual', 'openfoodfacts')),
  -- por 100 g
  kcal numeric(7, 2) not null default 0,
  protein_g numeric(6, 2) not null default 0,
  carbs_g numeric(6, 2) not null default 0,
  fat_g numeric(6, 2) not null default 0,
  fiber_g numeric(6, 2),
  serving_g numeric(6, 1),
  name_search text generated always as (public.search_norm(name || coalesce(' ' || brand, ''))) stored,
  created_at timestamptz not null default now(),
  unique (user_id, barcode)
);
create index user_foods_name_trgm on public.user_foods using gin (name_search extensions.gin_trgm_ops);
select public.apply_owner_rls('public.user_foods');

-- ---------- Pratos salvos (o prato da mãe, com os gramas dele) ----------
create table public.user_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  default_meal_type text check (default_meal_type in ('cafe', 'almoco', 'lanche', 'jantar', 'ceia', 'outro')),
  notes text,
  use_count integer not null default 0,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);
select public.apply_owner_rls('public.user_meals');

create table public.user_meal_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal_id uuid not null references public.user_meals (id) on delete cascade,
  food_id integer references public.foods (id),
  user_food_id uuid references public.user_foods (id) on delete cascade,
  grams numeric(6, 1) not null check (grams > 0),
  position smallint not null default 0,
  check ((food_id is not null) <> (user_food_id is not null))
);
select public.apply_owner_rls('public.user_meal_items');

-- ---------- Diário alimentar ----------
create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  meal_type text not null default 'outro' check (meal_type in ('cafe', 'almoco', 'lanche', 'jantar', 'ceia', 'outro')),
  name text not null,
  grams numeric(7, 1),
  kcal numeric(7, 1) not null default 0,
  protein_g numeric(6, 1) not null default 0,
  carbs_g numeric(6, 1) not null default 0,
  fat_g numeric(6, 1) not null default 0,
  food_id integer references public.foods (id),
  user_food_id uuid references public.user_foods (id) on delete set null,
  user_meal_id uuid references public.user_meals (id) on delete set null,
  items jsonb, -- snapshot dos itens quando vem de um prato salvo
  photo_path text, -- Storage: meal-photos/<user_id>/...
  created_at timestamptz not null default now()
);
create index food_logs_user_date on public.food_logs (user_id, date);
select public.apply_owner_rls('public.food_logs');

-- ---------- Busca de alimentos (TACO + próprios), sem acento e com fuzzy ----------
create or replace function public.search_foods(q text, lim integer default 20)
returns table (
  kind text,
  id text,
  name text,
  detail text,
  kcal numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  serving_g numeric,
  score real
)
language sql
stable
security invoker
set search_path = ''
as $$
  with nq as (select public.search_norm(coalesce(q, '')) as v)
  select * from (
    select 'user'::text, uf.id::text, uf.name, coalesce(uf.brand, 'Meus alimentos'),
           uf.kcal, uf.protein_g, uf.carbs_g, uf.fat_g, uf.serving_g,
           (extensions.similarity(uf.name_search, nq.v)
             + case when uf.name_search like nq.v || '%' then 0.6 else 0 end
             + case when uf.name_search like '%' || nq.v || '%' then 0.3 else 0 end
             + 0.15)::real as score
    from public.user_foods uf, nq
    where uf.user_id = (select auth.uid())
      and (uf.name_search operator(extensions.%) nq.v or uf.name_search like '%' || nq.v || '%')
    union all
    select 'taco'::text, f.id::text, f.name, f.category,
           f.kcal, f.protein_g, f.carbs_g, f.fat_g, null::numeric,
           (extensions.similarity(f.name_search, nq.v)
             + case when f.name_search like nq.v || '%' then 0.6 else 0 end
             + case when f.name_search like '%' || nq.v || '%' then 0.3 else 0 end
             -- pratos prontos para comer aparecem antes do ingrediente cru
             + case when f.name_search ~ '(cozid|grelhad|assad|refogad|frit)' then 0.08 else 0 end)::real
    from public.foods f, nq
    where f.name_search operator(extensions.%) nq.v
       or f.name_search like '%' || nq.v || '%'
       or extensions.word_similarity(nq.v, f.name_search) > 0.45
  ) r(kind, id, name, detail, kcal, protein_g, carbs_g, fat_g, serving_g, score)
  order by score desc, char_length(name)
  limit greatest(1, least(lim, 50))
$$;
