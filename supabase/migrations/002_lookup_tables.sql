-- Migration 002: Per-user lookup tables
-- Depends on: 001_users.sql (public.users)
-- Phase 3: SQLite → PostgreSQL schema provisioning

-- ─── category_groups ────────────────────────────────────────────────────────
CREATE TABLE public.category_groups (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  name       TEXT NOT NULL,
  is_system  BOOLEAN NOT NULL DEFAULT FALSE,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, type, name)
);

CREATE INDEX idx_category_groups_user_type
  ON public.category_groups (user_id, type);

-- ─── categories ─────────────────────────────────────────────────────────────
CREATE TABLE public.categories (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  type       TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon       TEXT NOT NULL DEFAULT '',
  color      TEXT NOT NULL DEFAULT '',
  group_name TEXT NOT NULL DEFAULT '',
  group_id   UUID REFERENCES public.category_groups (id) ON DELETE SET NULL,
  is_system  BOOLEAN NOT NULL DEFAULT FALSE,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_categories_user_id
  ON public.categories (user_id);

CREATE INDEX idx_categories_user_type
  ON public.categories (user_id, type);

CREATE INDEX idx_categories_group_id
  ON public.categories (group_id);
