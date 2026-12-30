-- Migration 001: Profile root (users)
-- Depends on: auth.users (Supabase managed)
-- Phase 3: SQLite → PostgreSQL schema provisioning
-- DO NOT EXECUTE manually — apply via Supabase CLI or Dashboard SQL editor

-- gen_random_uuid() is built-in on PostgreSQL 13+ (Supabase PG 15).
-- Extension kept for compatibility with older local tooling.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── users (profile root) ───────────────────────────────────────────────────
-- id is the tenant/profile PK; supabase_user_id links 0..1 profiles to auth.users.
-- Do NOT replace id with auth.users.id — the app supports multiple local profiles.
CREATE TABLE public.users (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  password_hash    TEXT,
  supabase_user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  monthly_income   NUMERIC(19, 4),
  starting_balance NUMERIC(19, 4),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_active_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Partial unique index: at most one linked profile per Supabase auth user.
-- Column-level UNIQUE omitted intentionally (allows multiple NULLs without redundant index).
CREATE UNIQUE INDEX idx_users_supabase_user_id
  ON public.users (supabase_user_id)
  WHERE supabase_user_id IS NOT NULL;
