-- =====================================================================
-- 0003 · Financeiro: potes (envelopes), categorias, entradas recorrentes,
--        lançamentos, contas a pagar e investimentos (manuais)
-- Valores em BRL, numeric(12,2), sempre positivos; o "kind" dá o sentido.
-- =====================================================================

create table public.fin_pots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null default 'livre' check (kind in ('livre', 'poupanca', 'investimento', 'objetivo')),
  description text,
  -- Distribuição automática quando entra dinheiro
  alloc_type text not null default 'percent' check (alloc_type in ('percent', 'fixed', 'none')),
  alloc_value numeric(12, 2) not null default 0 check (alloc_value >= 0),
  -- Objetivo (opcional)
  target_amount numeric(12, 2) check (target_amount > 0),
  target_date date,
  reached_at timestamptz,
  position smallint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
select public.apply_owner_rls('public.fin_pots');

alter table public.profiles
  add constraint profiles_free_pot_fk foreign key (free_pot_id) references public.fin_pots (id) on delete set null;

create table public.fin_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  icon text not null default 'tag',
  monthly_budget numeric(12, 2) check (monthly_budget >= 0),
  position smallint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
select public.apply_owner_rls('public.fin_categories');

create table public.fin_income_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null check (amount > 0),
  -- day_of_month: no dia X; first_business_day: primeiro dia útil (seg-sex) do mês
  rule text not null check (rule in ('day_of_month', 'first_business_day')),
  day_of_month smallint check (day_of_month between 1 and 31),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (rule <> 'day_of_month' or day_of_month is not null)
);
select public.apply_owner_rls('public.fin_income_sources');

create table public.fin_bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  amount numeric(12, 2) not null check (amount > 0),
  due_date date not null,
  recurrence text not null default 'none' check (recurrence in ('none', 'monthly')),
  category_id uuid references public.fin_categories (id) on delete set null,
  pot_id uuid references public.fin_pots (id) on delete set null,
  remind_days_before smallint not null default 2 check (remind_days_before between 0 and 30),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index fin_bills_user_due on public.fin_bills (user_id, due_date);
select public.apply_owner_rls('public.fin_bills');

create table public.fin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  -- income: entra num pote (pot_id null = "a distribuir")
  -- expense: sai de um pote, com categoria
  -- transfer: pot_id → to_pot_id
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  amount numeric(12, 2) not null check (amount > 0),
  description text,
  pot_id uuid references public.fin_pots (id) on delete set null,
  to_pot_id uuid references public.fin_pots (id) on delete set null,
  category_id uuid references public.fin_categories (id) on delete set null,
  income_source_id uuid references public.fin_income_sources (id) on delete set null,
  -- mês de referência da entrada recorrente (yyyy-mm-01), evita lançar duas vezes
  income_month date,
  bill_id uuid references public.fin_bills (id) on delete set null,
  group_id uuid, -- agrupa as partes de uma mesma distribuição de entrada
  created_at timestamptz not null default now(),
  check (kind <> 'transfer' or (pot_id is not null and to_pot_id is not null and pot_id <> to_pot_id))
);
create index fin_tx_user_date on public.fin_transactions (user_id, date);
create unique index fin_tx_income_once on public.fin_transactions (income_source_id, income_month, pot_id) nulls not distinct
  where kind = 'income' and income_source_id is not null;
select public.apply_owner_rls('public.fin_transactions');

-- Saldo por pote (view com security_invoker → respeita RLS de quem consulta)
create or replace view public.fin_pot_balances
with (security_invoker = true)
as
select
  p.id as pot_id,
  p.user_id,
  coalesce(sum(
    case
      when t.kind = 'income' and t.pot_id = p.id then t.amount
      when t.kind = 'expense' and t.pot_id = p.id then -t.amount
      when t.kind = 'transfer' and t.pot_id = p.id then -t.amount
      when t.kind = 'transfer' and t.to_pot_id = p.id then t.amount
      else 0
    end
  ), 0)::numeric(12, 2) as balance
from public.fin_pots p
left join public.fin_transactions t
  on t.user_id = p.user_id and (t.pot_id = p.id or t.to_pot_id = p.id)
group by p.id, p.user_id;

create table public.fin_investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  type text not null default 'outro'
    check (type in ('poupanca', 'cdb', 'tesouro', 'lci_lca', 'acoes', 'fii', 'cripto', 'outro')),
  invested_amount numeric(12, 2) not null default 0 check (invested_amount >= 0),
  current_value numeric(12, 2) not null default 0 check (current_value >= 0),
  start_date date not null,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
select public.apply_owner_rls('public.fin_investments');

-- Histórico de valores (para o gráfico de evolução). Sem cotação automática.
create table public.fin_investment_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  investment_id uuid not null references public.fin_investments (id) on delete cascade,
  date date not null,
  invested_amount numeric(12, 2) not null check (invested_amount >= 0),
  current_value numeric(12, 2) not null check (current_value >= 0),
  created_at timestamptz not null default now(),
  unique (investment_id, date)
);
select public.apply_owner_rls('public.fin_investment_snapshots');
