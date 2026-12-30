-- Migration 004: Row Level Security
-- Depends on: 001_users.sql, 002_lookup_tables.sql, 003_finance_tables.sql
-- Phase 3: SQLite → PostgreSQL schema provisioning
--
-- Auth model:
--   auth.users  →  public.users (via supabase_user_id)  →  all tenant data (via user_id)
-- Service role bypasses RLS automatically (use server-side only for bulk migration).

-- ─── RLS helper ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.current_profile_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id
  FROM public.users
  WHERE supabase_user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_profile_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_profile_ids() TO authenticated;

-- ─── users (profile root) ─────────────────────────────────────────────────────
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY users_select ON public.users
  FOR SELECT TO authenticated
  USING (supabase_user_id = auth.uid());

CREATE POLICY users_insert ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (supabase_user_id = auth.uid());

CREATE POLICY users_update ON public.users
  FOR UPDATE TO authenticated
  USING (supabase_user_id = auth.uid())
  WITH CHECK (supabase_user_id = auth.uid());

CREATE POLICY users_delete ON public.users
  FOR DELETE TO authenticated
  USING (supabase_user_id = auth.uid());

-- ─── category_groups ──────────────────────────────────────────────────────────
ALTER TABLE public.category_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY category_groups_select ON public.category_groups
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY category_groups_insert ON public.category_groups
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY category_groups_update ON public.category_groups
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY category_groups_delete ON public.category_groups
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── categories ───────────────────────────────────────────────────────────────
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY categories_select ON public.categories
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY categories_insert ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY categories_update ON public.categories
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY categories_delete ON public.categories
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── financial_goals ──────────────────────────────────────────────────────────
ALTER TABLE public.financial_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY financial_goals_select ON public.financial_goals
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY financial_goals_insert ON public.financial_goals
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY financial_goals_update ON public.financial_goals
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY financial_goals_delete ON public.financial_goals
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── accounts ─────────────────────────────────────────────────────────────────
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY accounts_select ON public.accounts
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY accounts_insert ON public.accounts
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY accounts_update ON public.accounts
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY accounts_delete ON public.accounts
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── goal_account_allocations ─────────────────────────────────────────────────
ALTER TABLE public.goal_account_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY goal_account_allocations_select ON public.goal_account_allocations
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY goal_account_allocations_insert ON public.goal_account_allocations
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY goal_account_allocations_update ON public.goal_account_allocations
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY goal_account_allocations_delete ON public.goal_account_allocations
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── transactions ─────────────────────────────────────────────────────────────
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY transactions_select ON public.transactions
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY transactions_insert ON public.transactions
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY transactions_update ON public.transactions
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY transactions_delete ON public.transactions
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── budgets ──────────────────────────────────────────────────────────────────
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY budgets_select ON public.budgets
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY budgets_insert ON public.budgets
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY budgets_update ON public.budgets
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY budgets_delete ON public.budgets
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── user_preferences ─────────────────────────────────────────────────────────
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_preferences_select ON public.user_preferences
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY user_preferences_insert ON public.user_preferences
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY user_preferences_update ON public.user_preferences
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY user_preferences_delete ON public.user_preferences
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── investment_details ───────────────────────────────────────────────────────
ALTER TABLE public.investment_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY investment_details_select ON public.investment_details
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY investment_details_insert ON public.investment_details
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY investment_details_update ON public.investment_details
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY investment_details_delete ON public.investment_details
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── obligations ──────────────────────────────────────────────────────────────
ALTER TABLE public.obligations ENABLE ROW LEVEL SECURITY;

CREATE POLICY obligations_select ON public.obligations
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY obligations_insert ON public.obligations
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY obligations_update ON public.obligations
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY obligations_delete ON public.obligations
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── net_worth_history ────────────────────────────────────────────────────────
ALTER TABLE public.net_worth_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY net_worth_history_select ON public.net_worth_history
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY net_worth_history_insert ON public.net_worth_history
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY net_worth_history_update ON public.net_worth_history
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY net_worth_history_delete ON public.net_worth_history
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── account_reconciliation ───────────────────────────────────────────────────
ALTER TABLE public.account_reconciliation ENABLE ROW LEVEL SECURITY;

CREATE POLICY account_reconciliation_select ON public.account_reconciliation
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY account_reconciliation_insert ON public.account_reconciliation
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY account_reconciliation_update ON public.account_reconciliation
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY account_reconciliation_delete ON public.account_reconciliation
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

-- ─── attachments ──────────────────────────────────────────────────────────────
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY attachments_select ON public.attachments
  FOR SELECT TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY attachments_insert ON public.attachments
  FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY attachments_update ON public.attachments
  FOR UPDATE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()))
  WITH CHECK (user_id IN (SELECT public.current_profile_ids()));

CREATE POLICY attachments_delete ON public.attachments
  FOR DELETE TO authenticated
  USING (user_id IN (SELECT public.current_profile_ids()));
