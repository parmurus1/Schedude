-- =====================================================================
-- 0005 · Notificações (Web Push), relatório semanal, Jarvis/IA e Storage
-- =====================================================================

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
select public.apply_owner_rls('public.push_subscriptions');

-- Preferências de notificação. NUNCA existe notificação de peso ou calorias.
create table public.notification_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  habits_enabled boolean not null default true,
  habits_time time not null default '20:30', -- lembrete geral dos hábitos pendentes
  bills_enabled boolean not null default true,
  weekly_report_enabled boolean not null default true,
  training_enabled boolean not null default true,
  training_time time not null default '17:00',
  updated_at timestamptz not null default now()
);
select public.apply_owner_rls('public.notification_settings');

-- Registro do que já foi enviado (evita duplicar). Escrito pelo cron (service role).
create table public.notification_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  ref text not null,
  sent_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
alter table public.notification_log enable row level security;
create policy "dono seleciona" on public.notification_log for select to authenticated using (user_id = (select auth.uid()));

-- ---------- Relatório semanal ----------
create table public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null, -- segunda-feira
  data jsonb not null,
  narrative text not null,
  ai_narrative text,
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);
select public.apply_owner_rls('public.weekly_reports');

-- ---------- IA (opcional) ----------
-- A chave fica criptografada (AES-256-GCM) com APP_ENCRYPTION_KEY, que só existe no servidor.
create table public.ai_credentials (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  provider text not null check (provider in ('gemini', 'anthropic', 'openai')),
  key_ciphertext text not null,
  key_hint text, -- últimos 4 caracteres, para mostrar na tela
  updated_at timestamptz not null default now()
);
select public.apply_owner_rls('public.ai_credentials');

create table public.jarvis_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  -- ação proposta pela IA aguardando confirmação (nunca grava direto)
  proposed_action jsonb,
  action_status text check (action_status in ('pending', 'confirmed', 'dismissed')),
  created_at timestamptz not null default now()
);
create index jarvis_messages_user on public.jarvis_messages (user_id, created_at);
select public.apply_owner_rls('public.jarvis_messages');

-- ---------- Storage: fotos (privadas, uma pasta por usuário) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('meal-photos', 'meal-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('progress-photos', 'progress-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos: dono lê" on storage.objects for select to authenticated
  using (bucket_id in ('meal-photos', 'progress-photos') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fotos: dono envia" on storage.objects for insert to authenticated
  with check (bucket_id in ('meal-photos', 'progress-photos') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fotos: dono altera" on storage.objects for update to authenticated
  using (bucket_id in ('meal-photos', 'progress-photos') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fotos: dono apaga" on storage.objects for delete to authenticated
  using (bucket_id in ('meal-photos', 'progress-photos') and (storage.foldername(name))[1] = (select auth.uid())::text);
