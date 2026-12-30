-- Migration 008: first-time setup for the web app.
-- Depends on migrations 001-007.
-- Creates the profile, default categories, and first account in one transaction.
-- SECURITY INVOKER, so row level security still applies to every statement.

CREATE OR REPLACE FUNCTION finance_internal.seed_default_categories(p_profile uuid)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  WITH defaults (type, group_name, name, icon, color) AS (
    VALUES
    ('income', 'Salary & Work', 'Payslip', 'briefcase', '#10b981'),
    ('income', 'Salary & Work', 'Bonus', 'gift', '#14b8a6'),
    ('income', 'Salary & Work', 'Freelance Income', 'laptop', '#06b6d4'),
    ('income', 'Investment Income', 'Interest', 'percent', '#6366f1'),
    ('income', 'Investment Income', 'Dividend', 'trending-up', '#8b5cf6'),
    ('income', 'Refunds & Credits', 'Refund', 'rotate-ccw', '#22c55e'),
    ('income', 'Refunds & Credits', 'Credit Card Reimbursement', 'credit-card', '#a855f7'),
    ('income', 'Refunds & Credits', 'Gift Received', 'gift', '#f59e0b'),
    ('income', 'Personal Transfers', 'Backup Return', 'repeat', '#0ea5e9'),
    ('income', 'Personal Transfers', 'Savings Hold Deposit', 'piggy-bank', '#64748b'),
    ('income', 'Other', 'Miscellaneous Income', 'circle-dollar', '#94a3b8'),
    ('expense', 'Housing & Living', 'Housing Essentials', 'home', '#f43f5e'),
    ('expense', 'Food & Dining', 'Restaurant Food', 'utensils', '#ef4444'),
    ('expense', 'Food & Dining', 'Online Food Orders', 'shopping-bag', '#f97316'),
    ('expense', 'Food & Dining', 'Health Food', 'leaf', '#22c55e'),
    ('expense', 'Personal Care', 'Skincare', 'sparkles', '#ec4899'),
    ('expense', 'Personal Care', 'Haircut', 'scissors', '#a855f7'),
    ('expense', 'Healthcare', 'Doctor Consultation', 'stethoscope', '#10b981'),
    ('expense', 'Healthcare', 'Specialist Care', 'user', '#14b8a6'),
    ('expense', 'Healthcare', 'Pharmacy', 'pill', '#06b6d4'),
    ('expense', 'Healthcare', 'Medical Tests', 'flask', '#0ea5e9'),
    ('expense', 'Healthcare', 'Medical Emergency', 'siren', '#ef4444'),
    ('expense', 'Insurance', 'Health Insurance', 'shield', '#6366f1'),
    ('expense', 'Agency / Business', 'Domain', 'globe', '#0ea5e9'),
    ('expense', 'Agency / Business', 'Email Service', 'mail', '#3b82f6'),
    ('expense', 'Agency / Business', 'Hosting', 'server', '#8b5cf6'),
    ('expense', 'Agency / Business', 'Software Subscription', 'code', '#a855f7'),
    ('expense', 'Transportation', 'Fuel', 'fuel', '#f59e0b'),
    ('expense', 'Transportation', 'Car Payment', 'car', '#f97316'),
    ('expense', 'Transportation', 'Repairs & Maintenance', 'wrench', '#eab308'),
    ('expense', 'Transportation', 'Registration', 'file-text', '#64748b'),
    ('expense', 'Transportation', 'Office Travel', 'briefcase', '#14b8a6'),
    ('expense', 'Transportation', 'Public Transit', 'train', '#3b82f6'),
    ('expense', 'Transportation', 'Driving Classes', 'steering-wheel', '#06b6d4'),
    ('expense', 'Transportation', 'Transportation Other', 'more-horizontal', '#94a3b8'),
    ('expense', 'Travel', 'Airfare', 'plane', '#0ea5e9'),
    ('expense', 'Travel', 'Hotel', 'building', '#6366f1'),
    ('expense', 'Travel', 'Travel Food', 'utensils', '#f43f5e'),
    ('expense', 'Travel', 'Travel Transport', 'map', '#22c55e'),
    ('expense', 'Travel', 'Travel Entertainment', 'clapperboard', '#a855f7'),
    ('expense', 'Utilities', 'Phone', 'phone', '#3b82f6'),
    ('expense', 'Utilities', 'TV', 'tv', '#6366f1'),
    ('expense', 'Utilities', 'Internet', 'wifi', '#0ea5e9'),
    ('expense', 'Utilities', 'Stationery', 'pen', '#64748b'),
    ('expense', 'Entertainment', 'Games', 'gamepad', '#a855f7'),
    ('expense', 'Entertainment', 'Music', 'music', '#ec4899'),
    ('expense', 'Entertainment', 'Sports', 'dumbbell', '#f97316'),
    ('expense', 'Entertainment', 'Photography', 'camera', '#0ea5e9'),
    ('expense', 'Entertainment', 'Outdoor Activities', 'mountain', '#22c55e'),
    ('expense', 'Personal Transfers', 'Backup Given', 'repeat', '#0ea5e9'),
    ('expense', 'Personal Transfers', 'Savings Return', 'piggy-bank', '#64748b'),
    ('expense', 'Other', 'Miscellaneous Expense', 'more-horizontal', '#94a3b8')
  ), new_groups AS (
    INSERT INTO public.category_groups (user_id, type, name, is_system)
    SELECT DISTINCT p_profile, d.type, d.group_name, true
    FROM defaults d
    RETURNING id, type, name
  )
  INSERT INTO public.categories (user_id, name, type, icon, color, group_name, group_id, is_system)
  SELECT p_profile, d.name, d.type, d.icon, d.color, d.group_name, g.id, true
  FROM defaults d
  JOIN new_groups g ON g.type = d.type AND g.name = d.group_name;
$$;

CREATE OR REPLACE FUNCTION public.create_finance_profile(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  auth_id uuid := auth.uid();
  profile_name text := btrim(COALESCE(payload->>'name', ''));
  profile uuid;
BEGIN
  IF auth_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- A double click or a retry must not run setup twice.
  PERFORM pg_advisory_xact_lock(hashtextextended(auth_id::text, 0));
  SELECT id INTO profile FROM public.users WHERE supabase_user_id = auth_id;

  IF profile IS NULL THEN
    IF profile_name = '' THEN
      RAISE EXCEPTION 'Name is required';
    END IF;
    IF jsonb_typeof(payload->'account') IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'First account details are required';
    END IF;

    profile := gen_random_uuid();
    INSERT INTO public.users (id, name, supabase_user_id)
    VALUES (profile, profile_name, auth_id);
    PERFORM finance_internal.seed_default_categories(profile);
    PERFORM public.create_finance_account(
      (payload->'account') || jsonb_build_object('userId', profile)
    );
  END IF;

  RETURN (
    SELECT to_jsonb(u) - 'password_hash' FROM public.users u WHERE u.id = profile
  );
END;
$$;

REVOKE ALL ON FUNCTION finance_internal.seed_default_categories(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_finance_profile(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION finance_internal.seed_default_categories(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_finance_profile(jsonb) TO authenticated;

-- Explicit table access, so setup does not depend on the project's default grants.
-- Row level security (migration 004) still limits each account to its own rows.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.users, public.category_groups, public.categories, public.financial_goals,
  public.accounts, public.goal_account_allocations, public.transactions, public.budgets,
  public.user_preferences, public.investment_details, public.obligations,
  public.net_worth_history, public.account_reconciliation, public.attachments
TO authenticated;
