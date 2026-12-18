-- Run this in your Supabase SQL Editor to enable durable world persistence
-- and the runtime kill-switch for community content modules.

create table if not exists public.world_state (
  namespace text not null check (namespace ~ '^[a-z0-9-]{2,48}$'),
  key text not null check (key ~ '^[a-zA-Z0-9._-]{1,64}$'),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (namespace, key)
);

create table if not exists public.disabled_modules (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,48}$'),
  reason text,
  disabled_at timestamptz not null default now()
);

-- Keep tables strictly server-side (accessed via SUPABASE_SERVICE_ROLE_KEY in Next.js API routes).
alter table public.world_state enable row level security;
alter table public.disabled_modules enable row level security;
