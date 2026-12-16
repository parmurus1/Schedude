-- =====================================================================
-- 0001 · Base: extensões, helpers e convenções
-- Convenção: toda tabela de usuário tem user_id (default auth.uid()) e RLS
-- com a política "dono" (user_id = auth.uid()) para select/insert/update/delete.
-- =====================================================================

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- unaccent() não é IMMUTABLE; este wrapper é, e pode ser usado em índice/coluna gerada.
create or replace function public.f_unaccent(text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, $1)
$$;

-- Normalização para busca: minúsculas e sem acento.
create or replace function public.search_norm(text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select lower(public.f_unaccent($1))
$$;

-- updated_at automático
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

-- Aplica RLS + política de dono numa tabela com coluna user_id.
create or replace function public.apply_owner_rls(tbl regclass)
returns void
language plpgsql
set search_path = ''
as $$
begin
  execute format('alter table %s enable row level security', tbl);
  execute format('drop policy if exists "dono seleciona" on %s', tbl);
  execute format('drop policy if exists "dono insere" on %s', tbl);
  execute format('drop policy if exists "dono altera" on %s', tbl);
  execute format('drop policy if exists "dono apaga" on %s', tbl);
  execute format('create policy "dono seleciona" on %s for select to authenticated using (user_id = (select auth.uid()))', tbl);
  execute format('create policy "dono insere" on %s for insert to authenticated with check (user_id = (select auth.uid()))', tbl);
  execute format('create policy "dono altera" on %s for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', tbl);
  execute format('create policy "dono apaga" on %s for delete to authenticated using (user_id = (select auth.uid()))', tbl);
end
$$;

revoke execute on function public.apply_owner_rls(regclass) from public, anon, authenticated;
