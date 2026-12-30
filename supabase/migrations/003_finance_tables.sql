-- Migration 003: Finance tables, indexes, and updated_at triggers
-- Depends on: 001_users.sql, 002_lookup_tables.sql
-- Phase 3: SQLite → PostgreSQL schema provisioning
-- Not migrated: app_settings (device-local; stays in Electron SQLite)

-- ─── financial_goals ────────────────────────────────────────────────────────
CREATE TABLE public.financial_goals (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  target_amount         NUMERIC(19, 4) NOT NULL,
  target_date           DATE,
  notes                 TEXT NOT NULL DEFAULT '',
  status                TEXT NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'completed', 'archived')),
  completion_date       DATE,
  final_progress_amount NUMERIC(19, 4),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_financial_goals_user_id
  ON public.financial_goals (user_id);

-- ─── accounts ─────────────────────────────────────────────────────────────────
CREATE TABLE public.accounts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  account_name      TEXT NOT NULL,
  provider_name     TEXT NOT NULL DEFAULT '',
  account_type      TEXT NOT NULL DEFAULT 'savings',
  current_balance   NUMERIC(19, 4) NOT NULL DEFAULT 0,
  opening_balance   NUMERIC(19, 4),
  include_in_total  BOOLEAN NOT NULL DEFAULT TRUE,
  notes             TEXT NOT NULL DEFAULT '',
  goal_id           UUID REFERENCES public.financial_goals (id) ON DELETE SET NULL,
  category_id       UUID REFERENCES public.categories (id) ON DELETE SET NULL,
  investment_status TEXT NOT NULL DEFAULT 'active'
                      CHECK (investment_status IN ('active', 'matured', 'closed')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_accounts_user_id
  ON public.accounts (user_id);

CREATE INDEX idx_accounts_goal_id
  ON public.accounts (goal_id);

CREATE INDEX idx_accounts_category_id
  ON public.accounts (category_id);

-- ─── goal_account_allocations ─────────────────────────────────────────────────
CREATE TABLE public.goal_account_allocations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  goal_id          UUID NOT NULL REFERENCES public.financial_goals (id) ON DELETE CASCADE,
  account_id       UUID NOT NULL REFERENCES public.accounts (id) ON DELETE CASCADE,
  allocated_amount NUMERIC(19, 4) NOT NULL,
  notes            TEXT NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (goal_id, account_id)
);

CREATE INDEX idx_goal_allocations_goal_id
  ON public.goal_account_allocations (goal_id);

CREATE INDEX idx_goal_allocations_account_id
  ON public.goal_account_allocations (account_id);

CREATE INDEX idx_goal_allocations_user_id
  ON public.goal_account_allocations (user_id);

-- ─── transactions ─────────────────────────────────────────────────────────────
CREATE TABLE public.transactions (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  type                   TEXT NOT NULL
                           CHECK (type IN (
                             'income', 'expense', 'transfer',
                             'withdrawal', 'deposit', 'investment'
                           )),
  source_account_id      UUID REFERENCES public.accounts (id) ON DELETE CASCADE,
  destination_account_id UUID REFERENCES public.accounts (id) ON DELETE CASCADE,
  category               TEXT NOT NULL,
  category_id            UUID REFERENCES public.categories (id) ON DELETE SET NULL,
  amount                 NUMERIC(19, 4) NOT NULL CHECK (amount >= 0),
  note                   TEXT NOT NULL DEFAULT '',
  transaction_date       DATE NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  investment_id          UUID REFERENCES public.accounts (id) ON DELETE SET NULL
);

CREATE INDEX idx_transactions_user_id
  ON public.transactions (user_id);

CREATE INDEX idx_transactions_date
  ON public.transactions (transaction_date);

CREATE INDEX idx_transactions_source_account
  ON public.transactions (source_account_id);

CREATE INDEX idx_transactions_destination_account
  ON public.transactions (destination_account_id);

CREATE INDEX idx_transactions_category_id
  ON public.transactions (category_id);

CREATE INDEX idx_transactions_investment_id
  ON public.transactions (investment_id);

-- ─── budgets ──────────────────────────────────────────────────────────────────
CREATE TABLE public.budgets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  category_id       UUID NOT NULL REFERENCES public.categories (id) ON DELETE CASCADE,
  monthly_limit     NUMERIC(19, 4) NOT NULL DEFAULT 0,
  warning_threshold NUMERIC(5, 2) NOT NULL DEFAULT 80,
  threshold_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  month             SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year              INTEGER NOT NULL CHECK (year >= 2000),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, category_id, month, year)
);

CREATE INDEX idx_budgets_user_month
  ON public.budgets (user_id, year, month);

-- ─── user_preferences ─────────────────────────────────────────────────────────
CREATE TABLE public.user_preferences (
  user_id       UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  setting_key   TEXT NOT NULL,
  setting_value TEXT NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, setting_key)
);

CREATE INDEX idx_user_preferences_user_id
  ON public.user_preferences (user_id);

-- ─── investment_details ───────────────────────────────────────────────────────
-- user_id denormalized from accounts for simpler RLS (backfill on data import).
CREATE TABLE public.investment_details (
  account_id             UUID PRIMARY KEY REFERENCES public.accounts (id) ON DELETE CASCADE,
  user_id                UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  detail_type            TEXT NOT NULL,
  linked_bank_account_id UUID REFERENCES public.accounts (id) ON DELETE SET NULL,
  metadata               JSONB NOT NULL DEFAULT '{}',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_investment_details_type
  ON public.investment_details (detail_type);

CREATE INDEX idx_investment_details_bank
  ON public.investment_details (linked_bank_account_id);

CREATE INDEX idx_investment_details_user_id
  ON public.investment_details (user_id);

-- ─── obligations ──────────────────────────────────────────────────────────────
CREATE TABLE public.obligations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  amount     NUMERIC(19, 4) NOT NULL,
  due_date   DATE NOT NULL,
  frequency  TEXT NOT NULL,
  notes      TEXT NOT NULL DEFAULT '',
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_obligations_user_id
  ON public.obligations (user_id);

CREATE INDEX idx_obligations_user_due_date
  ON public.obligations (user_id, due_date);

-- ─── net_worth_history ──────────────────────────────────────────────────────────
-- Single unique index (matches SQLite v13 idx_net_worth_history_user_day).
-- idx_net_worth_history_user_date omitted — same columns, redundant in PostgreSQL.
CREATE TABLE public.net_worth_history (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  net_worth     NUMERIC(19, 4) NOT NULL
);

CREATE UNIQUE INDEX idx_net_worth_history_user_day
  ON public.net_worth_history (user_id, snapshot_date);

-- ─── account_reconciliation ───────────────────────────────────────────────────
-- user_id denormalized from accounts for simpler RLS (backfill on data import).
CREATE TABLE public.account_reconciliation (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id     UUID NOT NULL REFERENCES public.accounts (id) ON DELETE CASCADE,
  user_id        UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  old_balance    NUMERIC(19, 4) NOT NULL,
  actual_balance NUMERIC(19, 4) NOT NULL,
  difference     NUMERIC(19, 4) NOT NULL,
  reason         TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_account_reconciliation_account_id
  ON public.account_reconciliation (account_id);

CREATE INDEX idx_account_reconciliation_created_at
  ON public.account_reconciliation (created_at);

CREATE INDEX idx_account_reconciliation_user_id
  ON public.account_reconciliation (user_id);

-- ─── attachments ──────────────────────────────────────────────────────────────
-- user_id denormalized for RLS; entity_id is polymorphic (no FK).
-- file_path holds local paths today; cloud import should map to Supabase Storage paths.
CREATE TABLE public.attachments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL
                CHECK (entity_type IN ('account', 'investment', 'goal', 'obligation')),
  entity_id   UUID NOT NULL,
  file_name   TEXT NOT NULL,
  file_path   TEXT NOT NULL,
  file_size   BIGINT NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_attachments_entity
  ON public.attachments (entity_type, entity_id);

CREATE INDEX idx_attachments_user_id
  ON public.attachments (user_id);

-- ─── updated_at triggers ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_financial_goals_updated_at
  BEFORE UPDATE ON public.financial_goals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_goal_account_allocations_updated_at
  BEFORE UPDATE ON public.goal_account_allocations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_investment_details_updated_at
  BEFORE UPDATE ON public.investment_details
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_obligations_updated_at
  BEFORE UPDATE ON public.obligations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
