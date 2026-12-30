-- Migration 007: atomic finance writes for the browser.
-- Depends on migrations 001–006. Do not rerun those.
-- Does not insert, update, or delete existing finance rows by itself.
-- Public functions are SECURITY INVOKER so existing RLS still applies.
-- Balance helpers stay callable by SECURITY INVOKER public RPCs.
-- A direct client call is rejected unless this transaction already resolved the session profile.
-- Profile identity comes from auth.uid(), not from a client-supplied user id.

CREATE SCHEMA IF NOT EXISTS finance_internal;
REVOKE ALL ON SCHEMA finance_internal FROM PUBLIC;
GRANT USAGE ON SCHEMA finance_internal TO authenticated;

CREATE OR REPLACE FUNCTION finance_internal.require_profile(requested uuid)
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  resolved uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT id INTO resolved
  FROM public.users
  WHERE supabase_user_id = auth.uid();

  IF resolved IS NULL THEN
    RAISE EXCEPTION 'No finance profile is linked to this account';
  END IF;

  IF requested IS NOT NULL AND requested <> resolved THEN
    RAISE EXCEPTION 'This profile is not available in this session';
  END IF;

  -- Transaction-local. PostgREST runs one RPC per request, so a direct helper
  -- call cannot reuse a flag set by an earlier request.
  PERFORM set_config('finance.ledger_call', 'on', true);
  RETURN resolved;
END;
$$;

CREATE OR REPLACE FUNCTION finance_internal.assert_ledger_caller()
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF current_setting('finance.ledger_call', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Direct invocation is not permitted';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION finance_internal.finance_uuid(value text)
RETURNS uuid
LANGUAGE plpgsql
IMMUTABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF value IS NULL OR btrim(value) = '' THEN
    RETURN NULL;
  END IF;
  RETURN value::uuid;
EXCEPTION
  WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Invalid id';
END;
$$;

CREATE OR REPLACE FUNCTION finance_internal.adjust_owned_balance(
  p_profile uuid,
  p_account uuid,
  p_delta numeric
) RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  PERFORM finance_internal.assert_ledger_caller();
  IF p_profile IS DISTINCT FROM finance_internal.require_profile(NULL) THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;
  IF p_delta = 0 THEN
    RETURN;
  END IF;
  IF p_account IS NULL THEN
    RAISE EXCEPTION 'Account is required';
  END IF;

  UPDATE public.accounts
  SET current_balance = current_balance + p_delta,
      updated_at = now()
  WHERE id = p_account
    AND user_id = p_profile;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION finance_internal.apply_finance_balance(
  p_profile uuid,
  p_type text,
  p_amount numeric,
  p_source uuid,
  p_destination uuid,
  p_direction integer
) RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  amt numeric := round(COALESCE(p_amount, 0), 4);
  dir integer := CASE WHEN p_direction < 0 THEN -1 ELSE 1 END;
BEGIN
  PERFORM finance_internal.assert_ledger_caller();
  IF p_profile IS DISTINCT FROM finance_internal.require_profile(NULL) THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;
  IF amt <= 0 THEN
    RETURN;
  END IF;

  IF p_type IN ('transfer', 'withdrawal', 'deposit', 'credit_card_payment', 'investment') THEN
    PERFORM finance_internal.adjust_owned_balance(p_profile, p_source, -amt * dir);
    PERFORM finance_internal.adjust_owned_balance(p_profile, p_destination, amt * dir);
  ELSIF p_type = 'income' THEN
    PERFORM finance_internal.adjust_owned_balance(p_profile, p_destination, amt * dir);
  ELSIF p_type = 'expense' THEN
    PERFORM finance_internal.adjust_owned_balance(p_profile, p_source, -amt * dir);
  ELSE
    RAISE EXCEPTION 'Unknown transaction type: %', p_type;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION finance_internal.remove_owned_account(
  p_profile uuid,
  p_account uuid
) RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  tx public.transactions%ROWTYPE;
BEGIN
  PERFORM finance_internal.assert_ledger_caller();
  IF p_profile IS DISTINCT FROM finance_internal.require_profile(NULL) THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;

  PERFORM 1
  FROM public.accounts
  WHERE id = p_account AND user_id = p_profile
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;

  FOR tx IN
    SELECT *
    FROM public.transactions
    WHERE user_id = p_profile
      AND (
        source_account_id = p_account
        OR destination_account_id = p_account
        OR investment_id = p_account
      )
    FOR UPDATE
  LOOP
    PERFORM finance_internal.apply_finance_balance(
      p_profile, tx.type, tx.amount, tx.source_account_id, tx.destination_account_id, -1
    );
  END LOOP;

  DELETE FROM public.accounts
  WHERE id = p_account AND user_id = p_profile;
END;
$$;

CREATE OR REPLACE FUNCTION finance_internal.finance_is_liquid(account_type text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT account_type IN ('savings', 'salary', 'cash', 'wallet', 'upi', 'other');
$$;

CREATE OR REPLACE FUNCTION finance_internal.finance_is_investment(account_type text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT account_type IN (
    'mutual_fund', 'stocks', 'fd', 'rd', 'gold', 'crypto',
    'retirement', 'other_investment', 'emergency_fund'
  );
$$;

CREATE OR REPLACE FUNCTION finance_internal.finance_is_bank(account_type text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT account_type IN ('savings', 'salary', 'other');
$$;

CREATE OR REPLACE FUNCTION finance_internal.finance_funding_amount(
  p_type text,
  p_balance numeric,
  p_metadata jsonb
) RETURNS numeric
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  meta jsonb := COALESCE(p_metadata, '{}'::jsonb);
  start_date date;
  end_date date;
  monthly numeric;
  total_months integer;
  completed_months integer;
BEGIN
  IF p_type = 'fd' THEN
    RETURN COALESCE(NULLIF(meta->>'principalAmount', '')::numeric, p_balance, 0);
  END IF;

  IF p_type = 'stocks' THEN
    RETURN COALESCE(NULLIF(meta->>'totalInvested', '')::numeric, 0);
  END IF;

  IF p_type = 'rd' THEN
    BEGIN
      start_date := NULLIF(meta->>'rdStartDate', '')::date;
      end_date := NULLIF(meta->>'rdMaturityDate', '')::date;
      monthly := NULLIF(meta->>'monthlyContribution', '')::numeric;
    EXCEPTION
      WHEN others THEN
        RETURN 0;
    END;

    IF start_date IS NULL OR end_date IS NULL OR monthly IS NULL OR monthly <= 0 OR end_date < start_date THEN
      RETURN 0;
    END IF;

    total_months := (
      (EXTRACT(year FROM age(end_date, start_date))::int * 12)
      + EXTRACT(month FROM age(end_date, start_date))::int
    );
    IF total_months < 0 THEN
      total_months := 0;
    END IF;

    IF CURRENT_DATE < start_date THEN
      completed_months := 0;
    ELSE
      completed_months := (
        (EXTRACT(year FROM age(CURRENT_DATE, start_date))::int * 12)
        + EXTRACT(month FROM age(CURRENT_DATE, start_date))::int
      );
    END IF;
    IF completed_months < 0 THEN
      completed_months := 0;
    ELSIF completed_months > total_months THEN
      completed_months := total_months;
    END IF;
    RETURN completed_months * monthly;
  END IF;

  RETURN COALESCE(p_balance, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_finance_transaction(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  tx_type text := payload->>'type';
  amount numeric;
  source_id uuid;
  dest_id uuid;
  category_id uuid;
  category_name text;
  tx_id uuid := gen_random_uuid();
  tx_date date;
  source_type text;
  dest_type text;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  amount := round(COALESCE((payload->>'amount')::numeric, 0), 4);
  tx_date := NULLIF(payload->>'date', '')::date;

  IF tx_date IS NULL THEN
    RAISE EXCEPTION 'Transaction date is required';
  END IF;
  IF amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;
  IF tx_type = 'investment' THEN
    RAISE EXCEPTION 'Use createInvestmentTransaction for investment transactions';
  END IF;
  IF tx_type NOT IN ('income', 'expense', 'transfer', 'withdrawal', 'deposit', 'credit_card_payment') THEN
    RAISE EXCEPTION 'Invalid transaction type: %', tx_type;
  END IF;

  IF tx_type = 'income' THEN
    dest_id := COALESCE(finance_internal.finance_uuid(payload->>'accountId'), finance_internal.finance_uuid(payload->>'destinationAccountId'));
    source_id := NULL;
    IF dest_id IS NULL THEN
      RAISE EXCEPTION 'Income requires a destination account';
    END IF;
  ELSIF tx_type = 'expense' THEN
    source_id := COALESCE(finance_internal.finance_uuid(payload->>'accountId'), finance_internal.finance_uuid(payload->>'sourceAccountId'));
    dest_id := NULL;
    IF source_id IS NULL THEN
      RAISE EXCEPTION 'Expense requires a source account';
    END IF;
  ELSE
    source_id := finance_internal.finance_uuid(payload->>'sourceAccountId');
    dest_id := finance_internal.finance_uuid(payload->>'destinationAccountId');
    IF source_id IS NULL OR dest_id IS NULL THEN
      RAISE EXCEPTION '% requires both source and destination accounts', tx_type;
    END IF;
    IF source_id = dest_id THEN
      RAISE EXCEPTION 'Source and destination accounts must be different';
    END IF;
  END IF;

  IF source_id IS NOT NULL THEN
    SELECT account_type INTO source_type FROM public.accounts WHERE id = source_id AND user_id = profile;
    IF source_type IS NULL THEN
      RAISE EXCEPTION 'Source account is not available in this session';
    END IF;
  END IF;
  IF dest_id IS NOT NULL THEN
    SELECT account_type INTO dest_type FROM public.accounts WHERE id = dest_id AND user_id = profile;
    IF dest_type IS NULL THEN
      RAISE EXCEPTION 'Destination account is not available in this session';
    END IF;
  END IF;

  IF tx_type IN ('income', 'expense') THEN
    category_id := finance_internal.finance_uuid(payload->>'categoryId');
    SELECT name INTO category_name
    FROM public.categories
    WHERE id = category_id AND user_id = profile AND type = tx_type;
    IF category_name IS NULL THEN
      RAISE EXCEPTION 'Category type does not match transaction type';
    END IF;
  ELSE
    category_id := NULL;
    category_name := CASE tx_type
      WHEN 'transfer' THEN 'Transfer'
      WHEN 'withdrawal' THEN 'Cash Withdrawal'
      WHEN 'deposit' THEN 'Cash Deposit'
      WHEN 'credit_card_payment' THEN 'Credit Card Payment'
    END;
  END IF;

  INSERT INTO public.transactions (
    id, user_id, type, source_account_id, destination_account_id,
    category, category_id, amount, note, transaction_date, created_at
  ) VALUES (
    tx_id, profile, tx_type, source_id, dest_id,
    category_name, category_id, amount, COALESCE(payload->>'note', ''), tx_date, now()
  );

  PERFORM finance_internal.apply_finance_balance(profile, tx_type, amount, source_id, dest_id, 1);

  RETURN (SELECT to_jsonb(t) FROM public.transactions t WHERE t.id = tx_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_finance_transaction(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  tx_id uuid := finance_internal.finance_uuid(payload->>'id');
  existing public.transactions%ROWTYPE;
  next_type text;
  v_amount numeric;
  source_id uuid;
  dest_id uuid;
  v_category_id uuid;
  category_name text;
  tx_date date;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));

  SELECT * INTO existing
  FROM public.transactions
  WHERE id = tx_id AND user_id = profile
  FOR UPDATE;

  IF existing.id IS NULL THEN
    RAISE EXCEPTION 'Transaction is not available in this session';
  END IF;
  IF existing.type = 'investment' THEN
    RAISE EXCEPTION 'Investment transactions are updated with the holding';
  END IF;

  next_type := COALESCE(payload->>'type', existing.type);
  IF next_type NOT IN ('income', 'expense', 'transfer', 'withdrawal', 'deposit', 'credit_card_payment') THEN
    RAISE EXCEPTION 'Invalid transaction type: %', next_type;
  END IF;
  v_amount := round(COALESCE((payload->>'amount')::numeric, existing.amount), 4);
  tx_date := COALESCE(NULLIF(payload->>'date', '')::date, existing.transaction_date);

  IF next_type = 'income' THEN
    dest_id := COALESCE(
      finance_internal.finance_uuid(payload->>'accountId'),
      finance_internal.finance_uuid(payload->>'destinationAccountId'),
      existing.destination_account_id
    );
    source_id := NULL;
  ELSIF next_type = 'expense' THEN
    source_id := COALESCE(
      finance_internal.finance_uuid(payload->>'accountId'),
      finance_internal.finance_uuid(payload->>'sourceAccountId'),
      existing.source_account_id
    );
    dest_id := NULL;
  ELSE
    source_id := COALESCE(finance_internal.finance_uuid(payload->>'sourceAccountId'), existing.source_account_id);
    dest_id := COALESCE(finance_internal.finance_uuid(payload->>'destinationAccountId'), existing.destination_account_id);
    IF source_id IS NULL OR dest_id IS NULL OR source_id = dest_id THEN
      RAISE EXCEPTION 'Source and destination accounts must be different';
    END IF;
  END IF;

  IF v_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;

  IF next_type IN ('income', 'expense') THEN
    v_category_id := COALESCE(finance_internal.finance_uuid(payload->>'categoryId'), existing.category_id);
    SELECT name INTO category_name
    FROM public.categories
    WHERE id = v_category_id AND user_id = profile AND type = next_type;
    IF category_name IS NULL THEN
      RAISE EXCEPTION 'Category type does not match transaction type';
    END IF;
  ELSE
    v_category_id := NULL;
    category_name := CASE next_type
      WHEN 'transfer' THEN 'Transfer'
      WHEN 'withdrawal' THEN 'Cash Withdrawal'
      WHEN 'deposit' THEN 'Cash Deposit'
      WHEN 'credit_card_payment' THEN 'Credit Card Payment'
      ELSE existing.category
    END;
  END IF;

  PERFORM finance_internal.apply_finance_balance(
    profile, existing.type, existing.amount,
    existing.source_account_id, existing.destination_account_id, -1
  );

  UPDATE public.transactions
  SET type = next_type,
      source_account_id = source_id,
      destination_account_id = dest_id,
      category = category_name,
      category_id = v_category_id,
      amount = v_amount,
      note = COALESCE(payload->>'note', existing.note),
      transaction_date = tx_date
  WHERE id = tx_id AND user_id = profile;

  PERFORM finance_internal.apply_finance_balance(profile, next_type, v_amount, source_id, dest_id, 1);

  RETURN (SELECT to_jsonb(t) FROM public.transactions t WHERE t.id = tx_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_finance_transaction(payload jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  tx_id uuid := finance_internal.finance_uuid(payload->>'id');
  existing public.transactions%ROWTYPE;
  holding uuid;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));

  SELECT * INTO existing
  FROM public.transactions
  WHERE id = tx_id AND user_id = profile
  FOR UPDATE;

  IF existing.id IS NULL THEN
    RETURN false;
  END IF;

  PERFORM finance_internal.apply_finance_balance(
    profile, existing.type, existing.amount,
    existing.source_account_id, existing.destination_account_id, -1
  );

  IF existing.type = 'investment' THEN
    holding := COALESCE(existing.investment_id, existing.destination_account_id);
    DELETE FROM public.transactions WHERE id = tx_id AND user_id = profile;
    IF holding IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.accounts WHERE id = holding AND user_id = profile
    ) THEN
      PERFORM finance_internal.remove_owned_account(profile, holding);
    END IF;
  ELSE
    DELETE FROM public.transactions WHERE id = tx_id AND user_id = profile;
  END IF;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_finance_account(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  account_id uuid := gen_random_uuid();
  account_name text := btrim(COALESCE(payload->>'accountName', ''));
  account_type text := COALESCE(NULLIF(payload->>'accountType', ''), 'savings');
  requested_balance numeric := COALESCE((payload->>'currentBalance')::numeric, 0);
  credit_limit numeric;
  goal_id uuid;
  category_id uuid;
  details jsonb := payload->'investmentDetails';
  metadata jsonb := COALESCE(details->'metadata', '{}'::jsonb);
  linked_bank uuid;
  funding numeric := 0;
  needs_funding boolean := false;
  initial_balance numeric;
  tx_id uuid;
  category_name text := 'Investment';
  funding_date date := CURRENT_DATE;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  IF account_name = '' THEN
    RAISE EXCEPTION 'Account name is required';
  END IF;
  IF NOT (
    account_type IN ('savings', 'salary', 'cash', 'wallet', 'upi', 'other', 'credit_card')
    OR finance_internal.finance_is_investment(account_type)
  ) THEN
    RAISE EXCEPTION 'Invalid account type';
  END IF;
  IF requested_balance < 0 AND account_type <> 'credit_card' THEN
    RAISE EXCEPTION 'Starting balance must be zero or positive';
  END IF;

  goal_id := finance_internal.finance_uuid(payload->>'goalId');
  category_id := finance_internal.finance_uuid(payload->>'categoryId');
  IF goal_id IS NOT NULL AND NOT finance_internal.finance_is_investment(account_type) THEN
    RAISE EXCEPTION 'Only investment holdings can be linked to a goal';
  END IF;
  IF goal_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.financial_goals WHERE id = goal_id AND user_id = profile
  ) THEN
    RAISE EXCEPTION 'Goal not found or does not belong to this profile';
  END IF;
  IF category_id IS NOT NULL THEN
    IF NOT finance_internal.finance_is_investment(account_type) THEN
      RAISE EXCEPTION 'Only investment holdings can have a category';
    END IF;
    SELECT name INTO category_name
    FROM public.categories
    WHERE id = category_id AND user_id = profile AND type = 'expense';
    IF category_name IS NULL THEN
      RAISE EXCEPTION 'Investment categories must be expense categories';
    END IF;
  END IF;

  IF payload ? 'creditLimit' AND account_type = 'credit_card' AND NULLIF(payload->>'creditLimit', '') IS NOT NULL THEN
    credit_limit := (payload->>'creditLimit')::numeric;
  ELSE
    credit_limit := NULL;
  END IF;

  IF finance_internal.finance_is_investment(account_type) AND details IS NOT NULL AND details <> 'null'::jsonb THEN
    linked_bank := finance_internal.finance_uuid(details->>'linkedBankAccountId');
    funding := round(finance_internal.finance_funding_amount(account_type, requested_balance, metadata), 4);
    needs_funding := linked_bank IS NOT NULL AND funding > 0;
    IF linked_bank IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.accounts bank
      WHERE bank.id = linked_bank
        AND bank.user_id = profile
        AND finance_internal.finance_is_bank(bank.account_type)
    ) THEN
      RAISE EXCEPTION 'Investment must be funded from a bank account (savings, salary, etc.)';
    END IF;
  END IF;

  initial_balance := CASE WHEN needs_funding THEN 0 ELSE requested_balance END;

  INSERT INTO public.accounts (
    id, user_id, account_name, provider_name, account_type,
    current_balance, opening_balance, credit_limit, include_in_total,
    notes, goal_id, category_id, investment_status, created_at, updated_at
  ) VALUES (
    account_id, profile, account_name, btrim(COALESCE(payload->>'providerName', '')), account_type,
    initial_balance, initial_balance, credit_limit, COALESCE((payload->>'includeInTotal')::boolean, true),
    COALESCE(payload->>'notes', ''), goal_id, category_id, 'active', now(), now()
  );

  IF finance_internal.finance_is_investment(account_type) AND details IS NOT NULL AND details <> 'null'::jsonb THEN
    IF account_type IN ('fd', 'rd') AND linked_bank IS NULL THEN
      RAISE EXCEPTION 'Linked bank account is required for FD and RD';
    END IF;
    INSERT INTO public.investment_details (
      account_id, user_id, detail_type, linked_bank_account_id, metadata, created_at, updated_at
    ) VALUES (
      account_id, profile, COALESCE(NULLIF(details->>'detailType', ''), account_type),
      linked_bank, metadata, now(), now()
    );
  END IF;

  IF needs_funding THEN
    IF metadata ? 'fdStartDate' THEN
      funding_date := NULLIF(metadata->>'fdStartDate', '')::date;
    ELSIF metadata ? 'rdStartDate' THEN
      funding_date := NULLIF(metadata->>'rdStartDate', '')::date;
    ELSIF metadata ? 'investmentDate' THEN
      funding_date := NULLIF(metadata->>'investmentDate', '')::date;
    END IF;
    tx_id := gen_random_uuid();
    INSERT INTO public.transactions (
      id, user_id, type, source_account_id, destination_account_id,
      category, category_id, amount, note, transaction_date, created_at, investment_id
    ) VALUES (
      tx_id, profile, 'investment', linked_bank, account_id,
      category_name, category_id, funding, '', COALESCE(funding_date, CURRENT_DATE), now(), account_id
    );
    PERFORM finance_internal.apply_finance_balance(profile, 'investment', funding, linked_bank, account_id, 1);
    IF requested_balance IS DISTINCT FROM funding THEN
      UPDATE public.accounts
      SET current_balance = requested_balance, updated_at = now()
      WHERE id = account_id AND user_id = profile;
    END IF;
    UPDATE public.accounts
    SET opening_balance = requested_balance, updated_at = now()
    WHERE id = account_id AND user_id = profile;
  END IF;

  RETURN (SELECT to_jsonb(a) FROM public.accounts a WHERE a.id = account_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_finance_account(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  v_account_id uuid := finance_internal.finance_uuid(payload->>'id');
  existing public.accounts%ROWTYPE;
  next_type text;
  linked_tx uuid;
  old_amount numeric;
  new_amount numeric;
  details jsonb := payload->'investmentDetails';
  v_metadata jsonb;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  SELECT * INTO existing FROM public.accounts WHERE id = v_account_id AND user_id = profile FOR UPDATE;
  IF existing.id IS NULL THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;

  next_type := COALESCE(NULLIF(payload->>'accountType', ''), existing.account_type);

  IF payload ? 'goalId' AND finance_internal.finance_uuid(payload->>'goalId') IS NOT NULL THEN
    IF NOT finance_internal.finance_is_investment(next_type) THEN
      RAISE EXCEPTION 'Only investment holdings can be linked to a goal';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.financial_goals
      WHERE id = finance_internal.finance_uuid(payload->>'goalId') AND user_id = profile
    ) THEN
      RAISE EXCEPTION 'Goal not found or does not belong to this profile';
    END IF;
  END IF;

  IF payload ? 'categoryId' AND finance_internal.finance_uuid(payload->>'categoryId') IS NOT NULL THEN
    IF NOT finance_internal.finance_is_investment(next_type) THEN
      RAISE EXCEPTION 'Only investment holdings can have a category';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.categories
      WHERE id = finance_internal.finance_uuid(payload->>'categoryId')
        AND user_id = profile
        AND type = 'expense'
    ) THEN
      RAISE EXCEPTION 'Investment categories must be expense categories';
    END IF;
  END IF;

  UPDATE public.accounts
  SET account_name = COALESCE(NULLIF(btrim(payload->>'accountName'), ''), account_name),
      provider_name = CASE WHEN payload ? 'providerName' THEN btrim(COALESCE(payload->>'providerName', '')) ELSE provider_name END,
      account_type = next_type,
      include_in_total = CASE WHEN payload ? 'includeInTotal' THEN (payload->>'includeInTotal')::boolean ELSE include_in_total END,
      notes = CASE WHEN payload ? 'notes' THEN COALESCE(payload->>'notes', '') ELSE notes END,
      credit_limit = CASE
        WHEN payload ? 'creditLimit' THEN NULLIF(payload->>'creditLimit', '')::numeric
        ELSE credit_limit
      END,
      goal_id = CASE
        WHEN payload ? 'goalId' AND finance_internal.finance_is_investment(next_type)
          THEN finance_internal.finance_uuid(payload->>'goalId')
        WHEN NOT finance_internal.finance_is_investment(next_type) THEN NULL
        ELSE goal_id
      END,
      category_id = CASE
        WHEN payload ? 'categoryId' AND finance_internal.finance_is_investment(next_type)
          THEN finance_internal.finance_uuid(payload->>'categoryId')
        ELSE category_id
      END,
      updated_at = now()
  WHERE id = v_account_id AND user_id = profile;

  IF details IS NOT NULL AND details <> 'null'::jsonb AND finance_internal.finance_is_investment(next_type) THEN
    v_metadata := COALESCE(details->'metadata', '{}'::jsonb);
    IF finance_internal.finance_uuid(details->>'linkedBankAccountId') IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.accounts bank
      WHERE bank.id = finance_internal.finance_uuid(details->>'linkedBankAccountId')
        AND bank.user_id = profile
        AND finance_internal.finance_is_bank(bank.account_type)
    ) THEN
      RAISE EXCEPTION 'Investment must be funded from a bank account (savings, salary, etc.)';
    END IF;
    INSERT INTO public.investment_details (
      account_id, user_id, detail_type, linked_bank_account_id, metadata, created_at, updated_at
    ) VALUES (
      v_account_id, profile, COALESCE(NULLIF(details->>'detailType', ''), next_type),
      finance_internal.finance_uuid(details->>'linkedBankAccountId'), v_metadata, now(), now()
    )
    ON CONFLICT (account_id) DO UPDATE
    SET detail_type = EXCLUDED.detail_type,
        linked_bank_account_id = EXCLUDED.linked_bank_account_id,
        metadata = EXCLUDED.metadata,
        updated_at = now();
  END IF;

  IF finance_internal.finance_is_investment(next_type) AND payload ? 'currentBalance' THEN
    IF (
      SELECT count(*)
      FROM public.transactions
      WHERE user_id = profile
        AND type = 'investment'
        AND (investment_id = v_account_id OR destination_account_id = v_account_id)
    ) > 1 THEN
      RAISE EXCEPTION 'Multiple investment transactions are linked to this holding. Resolve manually before editing.';
    END IF;

    SELECT id, amount INTO linked_tx, old_amount
    FROM public.transactions
    WHERE user_id = profile
      AND type = 'investment'
      AND (investment_id = v_account_id OR destination_account_id = v_account_id)
    ORDER BY created_at
    LIMIT 1;

    v_metadata := COALESCE((SELECT details_row.metadata FROM public.investment_details details_row WHERE details_row.account_id = v_account_id), '{}'::jsonb);
    new_amount := round(finance_internal.finance_funding_amount(next_type, (payload->>'currentBalance')::numeric, v_metadata), 4);

    IF linked_tx IS NOT NULL AND new_amount IS DISTINCT FROM old_amount THEN
      UPDATE public.transactions SET amount = new_amount WHERE id = linked_tx AND user_id = profile;
      PERFORM finance_internal.adjust_owned_balance(profile, (
        SELECT source_account_id FROM public.transactions WHERE id = linked_tx
      ), -(new_amount - old_amount));
      PERFORM finance_internal.adjust_owned_balance(profile, v_account_id, new_amount - old_amount);
    END IF;

    UPDATE public.accounts
    SET current_balance = CASE
          WHEN next_type = 'stocks' THEN (payload->>'currentBalance')::numeric
          WHEN linked_tx IS NOT NULL THEN new_amount
          ELSE (payload->>'currentBalance')::numeric
        END,
        updated_at = now()
    WHERE id = v_account_id AND user_id = profile;
  ELSIF payload ? 'currentBalance' THEN
    UPDATE public.accounts
    SET current_balance = (payload->>'currentBalance')::numeric, updated_at = now()
    WHERE id = v_account_id AND user_id = profile;
  END IF;

  RETURN (SELECT to_jsonb(a) FROM public.accounts a WHERE a.id = v_account_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_opening_balance(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  account_id uuid := finance_internal.finance_uuid(payload->>'id');
  opening numeric := (payload->>'openingBalance')::numeric;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  IF opening IS NULL OR opening < 0 THEN
    RAISE EXCEPTION 'Opening balance must be a valid non-negative number';
  END IF;
  UPDATE public.accounts
  SET opening_balance = opening, updated_at = now()
  WHERE id = account_id AND user_id = profile;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;
  RETURN (SELECT to_jsonb(a) FROM public.accounts a WHERE a.id = account_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_finance_account(payload jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  account_id uuid := finance_internal.finance_uuid(payload->>'id');
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  IF NOT EXISTS (
    SELECT 1 FROM public.accounts WHERE id = account_id AND user_id = profile
  ) THEN
    RETURN false;
  END IF;

  PERFORM finance_internal.remove_owned_account(profile, account_id);
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_investment_transaction(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  source_id uuid := finance_internal.finance_uuid(payload->>'sourceAccountId');
  account_type text := payload->>'investmentAccountType';
  account_name text := btrim(COALESCE(payload->>'investmentName', ''));
  amount numeric := round(COALESCE((payload->>'amount')::numeric, 0), 4);
  account_id uuid := gen_random_uuid();
  tx_id uuid := gen_random_uuid();
  category_id uuid := finance_internal.finance_uuid(payload->>'categoryId');
  category_name text := 'Investment';
  goal_id uuid := finance_internal.finance_uuid(payload->>'goalId');
  provider text;
  metadata jsonb;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  IF NOT finance_internal.finance_is_investment(account_type) THEN
    RAISE EXCEPTION 'Invalid investment type';
  END IF;
  IF account_name = '' THEN
    RAISE EXCEPTION 'Investment name is required';
  END IF;
  IF amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;
  IF source_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.accounts bank
    WHERE bank.id = source_id AND bank.user_id = profile AND finance_internal.finance_is_bank(bank.account_type)
  ) THEN
    RAISE EXCEPTION 'Investment must be funded from a bank account (savings, salary, etc.) — not cash, wallet, or credit';
  END IF;
  IF NULLIF(payload->>'date', '') IS NULL THEN
    RAISE EXCEPTION 'Transaction date is required';
  END IF;
  IF goal_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.financial_goals WHERE id = goal_id AND user_id = profile
  ) THEN
    RAISE EXCEPTION 'Goal not found or does not belong to this profile';
  END IF;
  IF category_id IS NOT NULL THEN
    SELECT name INTO category_name
    FROM public.categories
    WHERE id = category_id AND user_id = profile AND type = 'expense';
    IF category_name IS NULL THEN
      RAISE EXCEPTION 'Investment categories must be expense categories';
    END IF;
  END IF;

  SELECT COALESCE(NULLIF(bank.provider_name, ''), bank.account_name) INTO provider
  FROM public.accounts bank WHERE bank.id = source_id AND bank.user_id = profile;

  INSERT INTO public.accounts (
    id, user_id, account_name, provider_name, account_type,
    current_balance, opening_balance, include_in_total, notes,
    goal_id, category_id, investment_status, created_at, updated_at
  ) VALUES (
    account_id, profile, account_name, provider, account_type,
    0, 0, true, '', goal_id, category_id, 'active', now(), now()
  );

  metadata := CASE account_type
    WHEN 'fd' THEN jsonb_build_object('principalAmount', amount, 'createdViaTransaction', true)
    WHEN 'rd' THEN jsonb_build_object('createdViaTransaction', true)
    WHEN 'stocks' THEN jsonb_build_object('stockName', account_name, 'createdViaTransaction', true, 'totalInvested', amount)
    ELSE NULL
  END;
  IF metadata IS NOT NULL THEN
    INSERT INTO public.investment_details (
      account_id, user_id, detail_type, linked_bank_account_id, metadata, created_at, updated_at
    ) VALUES (
      account_id, profile, account_type,
      CASE WHEN account_type IN ('fd', 'rd') THEN source_id ELSE NULL END,
      metadata, now(), now()
    );
  END IF;

  INSERT INTO public.transactions (
    id, user_id, type, source_account_id, destination_account_id,
    category, category_id, amount, note, transaction_date, created_at, investment_id
  ) VALUES (
    tx_id, profile, 'investment', source_id, account_id,
    category_name, category_id, amount, COALESCE(payload->>'note', ''),
    (payload->>'date')::date, now(), account_id
  );
  PERFORM finance_internal.apply_finance_balance(profile, 'investment', amount, source_id, account_id, 1);

  RETURN jsonb_build_object('transactionId', tx_id, 'investmentAccountId', account_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_investment_matured(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  v_account_id uuid := finance_internal.finance_uuid(payload->>'accountId');
  account public.accounts%ROWTYPE;
  details public.investment_details%ROWTYPE;
  maturity date;
  recorded numeric;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  SELECT * INTO account FROM public.accounts WHERE id = v_account_id AND user_id = profile FOR UPDATE;
  IF account.id IS NULL OR account.account_type NOT IN ('fd', 'rd') THEN
    RAISE EXCEPTION 'Only FD and RD investments support maturity workflows';
  END IF;
  IF COALESCE(account.investment_status, 'active') <> 'active' THEN
    RAISE EXCEPTION 'Only active investments can be marked matured';
  END IF;

  SELECT * INTO details FROM public.investment_details WHERE account_id = v_account_id;
  maturity := NULLIF(COALESCE(
    CASE WHEN account.account_type = 'fd' THEN details.metadata->>'fdMaturityDate' ELSE details.metadata->>'rdMaturityDate' END,
    ''
  ), '')::date;
  IF maturity IS NULL OR maturity > CURRENT_DATE THEN
    RAISE EXCEPTION 'Investment is not yet eligible for maturity';
  END IF;

  IF account.account_type = 'rd' THEN
    recorded := COALESCE(
      NULLIF(details.metadata->>'finalValue', '')::numeric,
      NULLIF(details.metadata->>'expectedMaturityAmount', '')::numeric,
      NULLIF(finance_internal.finance_funding_amount('rd', account.current_balance, details.metadata), 0),
      account.current_balance
    );
  ELSE
    recorded := COALESCE(
      NULLIF(details.metadata->>'maturityAmount', '')::numeric,
      NULLIF(details.metadata->>'expectedMaturityAmount', '')::numeric,
      NULLIF(details.metadata->>'principalAmount', '')::numeric,
      account.current_balance
    );
  END IF;

  UPDATE public.investment_details
  SET metadata = metadata || CASE
        WHEN account.account_type = 'fd' THEN jsonb_build_object('maturityAmount', recorded, 'maturityRecordedAt', CURRENT_DATE)
        ELSE jsonb_build_object('finalValue', recorded, 'completionDate', maturity, 'maturityRecordedAt', CURRENT_DATE)
      END,
      updated_at = now()
  WHERE account_id = v_account_id AND user_id = profile;

  UPDATE public.accounts
  SET investment_status = 'matured', updated_at = now()
  WHERE id = v_account_id AND user_id = profile;

  RETURN (SELECT to_jsonb(a) FROM public.accounts a WHERE a.id = v_account_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.settle_matured_investment(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  v_account_id uuid := finance_internal.finance_uuid(payload->>'accountId');
  dest_id uuid := finance_internal.finance_uuid(payload->>'destinationAccountId');
  account public.accounts%ROWTYPE;
  details public.investment_details%ROWTYPE;
  amount numeric;
  tx_id uuid := gen_random_uuid();
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  SELECT * INTO account FROM public.accounts WHERE id = v_account_id AND user_id = profile FOR UPDATE;
  IF account.id IS NULL OR account.account_type NOT IN ('fd', 'rd') THEN
    RAISE EXCEPTION 'Only FD and RD investments support maturity workflows';
  END IF;
  IF account.investment_status IS DISTINCT FROM 'matured' THEN
    RAISE EXCEPTION 'Only matured investments can be settled';
  END IF;
  IF dest_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.accounts bank
    WHERE bank.id = dest_id AND bank.user_id = profile AND finance_internal.finance_is_bank(bank.account_type)
  ) THEN
    RAISE EXCEPTION 'Settlement must transfer to a bank account (savings, salary, etc.)';
  END IF;

  SELECT * INTO details FROM public.investment_details WHERE account_id = v_account_id;
  amount := round(COALESCE(
    NULLIF(details.metadata->>'maturityAmount', '')::numeric,
    NULLIF(details.metadata->>'finalValue', '')::numeric,
    NULLIF(details.metadata->>'expectedMaturityAmount', '')::numeric,
    account.current_balance
  ), 4);
  IF amount <= 0 THEN
    RAISE EXCEPTION 'Maturity amount must be greater than zero';
  END IF;

  IF account.current_balance < amount THEN
    PERFORM finance_internal.adjust_owned_balance(profile, v_account_id, amount - account.current_balance);
  END IF;

  INSERT INTO public.transactions (
    id, user_id, type, source_account_id, destination_account_id,
    category, category_id, amount, note, transaction_date, created_at, investment_id
  ) VALUES (
    tx_id, profile, 'transfer', v_account_id, dest_id,
    'Transfer', NULL, amount, 'Maturity settlement — ' || account.account_name,
    CURRENT_DATE, now(), v_account_id
  );
  PERFORM finance_internal.apply_finance_balance(profile, 'transfer', amount, v_account_id, dest_id, 1);

  UPDATE public.accounts
  SET investment_status = 'closed', include_in_total = false, updated_at = now()
  WHERE id = v_account_id AND user_id = profile;

  RETURN jsonb_build_object('transactionId', tx_id, 'accountId', v_account_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.reconcile_finance_account(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  account_id uuid := finance_internal.finance_uuid(payload->>'accountId');
  actual numeric := (payload->>'actualBalance')::numeric;
  account public.accounts%ROWTYPE;
  rec_id uuid := gen_random_uuid();
BEGIN
  profile := finance_internal.require_profile(NULL);
  IF actual IS NULL THEN
    RAISE EXCEPTION 'Actual balance must be a valid number';
  END IF;
  SELECT * INTO account FROM public.accounts WHERE id = account_id AND user_id = profile FOR UPDATE;
  IF account.id IS NULL THEN
    RAISE EXCEPTION 'Account is not available in this session';
  END IF;
  IF account.account_type = 'credit_card' THEN
    IF actual > 0 THEN
      RAISE EXCEPTION 'Outstanding balance must be a valid non-negative amount';
    END IF;
  ELSIF actual < 0 THEN
    RAISE EXCEPTION 'Actual balance must be a valid non-negative number';
  END IF;

  INSERT INTO public.account_reconciliation (
    id, account_id, user_id, old_balance, actual_balance, difference, reason, created_at
  ) VALUES (
    rec_id, account_id, profile, account.current_balance, actual,
    actual - account.current_balance, btrim(COALESCE(payload->>'reason', '')), now()
  );

  UPDATE public.accounts
  SET current_balance = actual, updated_at = now()
  WHERE id = account_id AND user_id = profile;

  RETURN jsonb_build_object(
    'reconciliationId', rec_id,
    'accountId', account_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_finance_budget(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  v_category_id uuid := finance_internal.finance_uuid(payload->>'categoryId');
  month_num integer := (payload->>'month')::integer;
  year_num integer := (payload->>'year')::integer;
  limit_amount numeric := (payload->>'monthlyLimit')::numeric;
  threshold numeric := COALESCE((payload->>'warningThreshold')::numeric, 80);
  enabled boolean := COALESCE((payload->>'thresholdEnabled')::boolean, true);
  budget_id uuid;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  IF v_category_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.categories WHERE id = v_category_id AND user_id = profile AND type = 'expense'
  ) THEN
    RAISE EXCEPTION 'Budgets apply only to expense categories';
  END IF;
  IF limit_amount IS NULL OR limit_amount < 0 THEN
    RAISE EXCEPTION 'Monthly limit must be a non-negative number';
  END IF;
  IF month_num < 1 OR month_num > 12 OR year_num IS NULL THEN
    RAISE EXCEPTION 'Valid month and year are required';
  END IF;
  threshold := LEAST(100, GREATEST(0, threshold));

  SELECT id INTO budget_id
  FROM public.budgets
  WHERE user_id = profile
    AND category_id = v_category_id
    AND month = month_num
    AND year = year_num;

  IF budget_id IS NULL THEN
    budget_id := gen_random_uuid();
    INSERT INTO public.budgets (
      id, user_id, category_id, monthly_limit, warning_threshold, threshold_enabled, month, year, created_at
    ) VALUES (
      budget_id, profile, v_category_id, limit_amount, threshold, enabled, month_num, year_num, now()
    );
  ELSE
    UPDATE public.budgets
    SET monthly_limit = limit_amount,
        warning_threshold = threshold,
        threshold_enabled = enabled
    WHERE id = budget_id AND user_id = profile;
  END IF;

  RETURN (SELECT to_jsonb(b) FROM public.budgets b WHERE b.id = budget_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_finance_budget(payload jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  budget_id uuid := finance_internal.finance_uuid(payload->>'id');
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  DELETE FROM public.budgets WHERE id = budget_id AND user_id = profile;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.copy_finance_budgets(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  source_month integer := (payload->>'sourceMonth')::integer;
  source_year integer := (payload->>'sourceYear')::integer;
  target_month integer := (payload->>'targetMonth')::integer;
  target_year integer := (payload->>'targetYear')::integer;
  copy_mode text := COALESCE(payload->>'mode', 'skip');
  copied integer := 0;
  skipped integer := 0;
  error_count integer := 0;
  src record;
  existing_id uuid;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  IF source_month IS NULL OR source_year IS NULL OR target_month IS NULL OR target_year IS NULL
     OR source_month NOT BETWEEN 1 AND 12 OR target_month NOT BETWEEN 1 AND 12 THEN
    RAISE EXCEPTION 'Valid source month and year are required';
  END IF;
  IF source_month = target_month AND source_year = target_year THEN
    RAISE EXCEPTION 'Source and target month must be different';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.budgets
    WHERE user_id = profile AND month = source_month AND year = source_year
  ) THEN
    RAISE EXCEPTION 'No budgets found in the source month';
  END IF;

  FOR src IN
    SELECT * FROM public.budgets
    WHERE user_id = profile AND month = source_month AND year = source_year
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.categories
      WHERE id = src.category_id AND user_id = profile AND type = 'expense'
    ) THEN
      error_count := error_count + 1;
      CONTINUE;
    END IF;

    SELECT id INTO existing_id
    FROM public.budgets
    WHERE user_id = profile AND category_id = src.category_id
      AND month = target_month AND year = target_year;

    IF existing_id IS NOT NULL AND copy_mode = 'skip' THEN
      skipped := skipped + 1;
      CONTINUE;
    END IF;

    IF existing_id IS NOT NULL THEN
      UPDATE public.budgets
      SET monthly_limit = src.monthly_limit,
          warning_threshold = src.warning_threshold,
          threshold_enabled = src.threshold_enabled
      WHERE id = existing_id AND user_id = profile;
    ELSE
      INSERT INTO public.budgets (
        id, user_id, category_id, monthly_limit, warning_threshold, threshold_enabled, month, year, created_at
      ) VALUES (
        gen_random_uuid(), profile, src.category_id, src.monthly_limit,
        src.warning_threshold, src.threshold_enabled, target_month, target_year, now()
      );
    END IF;
    copied := copied + 1;
  END LOOP;

  RETURN jsonb_build_object('copied', copied, 'skipped', skipped, 'errors', error_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.save_finance_preferences(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  entry record;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));
  FOR entry IN
    SELECT key, value FROM jsonb_each_text(COALESCE(payload->'preferences', '{}'::jsonb))
  LOOP
    IF btrim(entry.key) = '' OR entry.value IS NULL THEN
      CONTINUE;
    END IF;
    IF btrim(entry.key) NOT IN (
      'preferred_currency',
      'financial_year_start_month',
      'avatar_color',
      'default_landing_page',
      'allow_negative_balances',
      'show_negative_balance_warning',
      'default_transaction_date_today',
      'default_account_id',
      'hide_balances_on_open',
      'quick_add_mode',
      'compact_mode'
    ) THEN
      RAISE EXCEPTION 'Unknown preference key';
    END IF;
    INSERT INTO public.user_preferences (user_id, setting_key, setting_value, updated_at)
    VALUES (profile, btrim(entry.key), entry.value, now())
    ON CONFLICT (user_id, setting_key) DO UPDATE
    SET setting_value = EXCLUDED.setting_value, updated_at = now();
  END LOOP;
  RETURN COALESCE(
    (SELECT jsonb_object_agg(setting_key, setting_value)
     FROM public.user_preferences WHERE user_id = profile),
    '{}'::jsonb
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.write_finance_category(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  action text := payload->>'action';
  group_row public.category_groups%ROWTYPE;
  category_row public.categories%ROWTYPE;
  new_id uuid;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));

  IF action = 'create_group' THEN
    IF payload->>'type' NOT IN ('income', 'expense') OR btrim(COALESCE(payload->>'name', '')) = '' THEN
      RAISE EXCEPTION 'Group name and type are required';
    END IF;
    new_id := gen_random_uuid();
    INSERT INTO public.category_groups (id, user_id, type, name, is_system, is_active, created_at)
    VALUES (new_id, profile, payload->>'type', btrim(payload->>'name'), false, true, now());
    RETURN (SELECT to_jsonb(g) FROM public.category_groups g WHERE g.id = new_id);
  ELSIF action = 'rename_group' THEN
    UPDATE public.category_groups
    SET name = btrim(payload->>'name')
    WHERE id = finance_internal.finance_uuid(payload->>'groupId') AND user_id = profile
    RETURNING * INTO group_row;
    IF group_row.id IS NULL THEN
      RAISE EXCEPTION 'Group not found';
    END IF;
    UPDATE public.categories
    SET group_name = group_row.name
    WHERE group_id = group_row.id AND user_id = profile;
    RETURN to_jsonb(group_row);
  ELSIF action = 'deactivate_group' THEN
    UPDATE public.category_groups
    SET is_active = false
    WHERE id = finance_internal.finance_uuid(payload->>'groupId') AND user_id = profile
    RETURNING * INTO group_row;
    IF group_row.id IS NULL THEN
      RAISE EXCEPTION 'Group not found';
    END IF;
    UPDATE public.categories
    SET is_active = false
    WHERE group_id = group_row.id AND user_id = profile;
    RETURN to_jsonb(group_row);
  ELSIF action = 'create_category' THEN
    SELECT * INTO group_row
    FROM public.category_groups
    WHERE id = finance_internal.finance_uuid(payload->>'groupId')
      AND user_id = profile
      AND type = payload->>'type'
      AND is_active = true;
    IF group_row.id IS NULL OR btrim(COALESCE(payload->>'name', '')) = '' THEN
      RAISE EXCEPTION 'Invalid group for this profile';
    END IF;
    new_id := gen_random_uuid();
    INSERT INTO public.categories (
      id, user_id, name, type, icon, color, group_name, group_id, is_system, is_active, created_at
    ) VALUES (
      new_id, profile, btrim(payload->>'name'), payload->>'type', '', '', group_row.name, group_row.id, false, true, now()
    );
    RETURN (SELECT to_jsonb(c) FROM public.categories c WHERE c.id = new_id);
  ELSIF action = 'rename_category' THEN
    UPDATE public.categories
    SET name = btrim(payload->>'name')
    WHERE id = finance_internal.finance_uuid(payload->>'categoryId') AND user_id = profile
    RETURNING * INTO category_row;
    IF category_row.id IS NULL THEN
      RAISE EXCEPTION 'Category not found';
    END IF;
    RETURN to_jsonb(category_row);
  ELSIF action = 'set_category_active' THEN
    UPDATE public.categories
    SET is_active = COALESCE((payload->>'isActive')::boolean, true)
    WHERE id = finance_internal.finance_uuid(payload->>'categoryId') AND user_id = profile
    RETURNING * INTO category_row;
    IF category_row.id IS NULL THEN
      RAISE EXCEPTION 'Category not found';
    END IF;
    RETURN to_jsonb(category_row);
  ELSIF action = 'move_category' THEN
    SELECT * INTO category_row
    FROM public.categories
    WHERE id = finance_internal.finance_uuid(payload->>'categoryId') AND user_id = profile;
    SELECT * INTO group_row
    FROM public.category_groups
    WHERE id = finance_internal.finance_uuid(payload->>'groupId') AND user_id = profile AND is_active = true;
    IF category_row.id IS NULL OR group_row.id IS NULL OR group_row.type <> category_row.type THEN
      RAISE EXCEPTION 'Group type does not match category type';
    END IF;
    UPDATE public.categories
    SET group_id = group_row.id, group_name = group_row.name
    WHERE id = category_row.id AND user_id = profile
    RETURNING * INTO category_row;
    RETURN to_jsonb(category_row);
  END IF;

  RAISE EXCEPTION 'Unknown category action';
END;
$$;

CREATE OR REPLACE FUNCTION public.write_finance_goal(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  action text := payload->>'action';
  v_goal_id uuid := finance_internal.finance_uuid(COALESCE(payload->>'id', payload->>'goalId'));
  goal public.financial_goals%ROWTYPE;
  current_amount numeric;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));

  IF action = 'create' THEN
    IF btrim(COALESCE(payload->>'name', '')) = '' THEN
      RAISE EXCEPTION 'Goal name is required';
    END IF;
    IF COALESCE((payload->>'targetAmount')::numeric, 0) <= 0 THEN
      RAISE EXCEPTION 'Target amount must be a positive number';
    END IF;
    v_goal_id := gen_random_uuid();
    INSERT INTO public.financial_goals (
      id, user_id, name, target_amount, target_date, notes, status, created_at, updated_at
    ) VALUES (
      v_goal_id, profile, btrim(payload->>'name'), (payload->>'targetAmount')::numeric,
      NULLIF(payload->>'targetDate', '')::date, COALESCE(payload->>'notes', ''), 'active', now(), now()
    );
  ELSIF action = 'update' THEN
    UPDATE public.financial_goals
    SET name = COALESCE(NULLIF(btrim(payload->>'name'), ''), name),
        target_amount = COALESCE((payload->>'targetAmount')::numeric, target_amount),
        target_date = CASE WHEN payload ? 'targetDate' THEN NULLIF(payload->>'targetDate', '')::date ELSE target_date END,
        notes = CASE WHEN payload ? 'notes' THEN COALESCE(payload->>'notes', '') ELSE notes END,
        updated_at = now()
    WHERE id = v_goal_id AND user_id = profile;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Goal not found or access denied';
    END IF;
  ELSIF action = 'delete' THEN
    DELETE FROM public.financial_goals WHERE id = v_goal_id AND user_id = profile;
    RETURN jsonb_build_object('deleted', true);
  ELSIF action = 'complete' THEN
    SELECT * INTO goal FROM public.financial_goals WHERE id = v_goal_id AND user_id = profile;
    IF goal.id IS NULL OR goal.status <> 'active' THEN
      RAISE EXCEPTION 'Only active goals can be marked complete';
    END IF;
    SELECT COALESCE(SUM(
      CASE
        WHEN accounts.account_type = 'rd' THEN COALESCE(
          NULLIF(finance_internal.finance_funding_amount('rd', accounts.current_balance, details.metadata), 0),
          accounts.current_balance
        )
        ELSE accounts.current_balance
      END
    ), 0) INTO current_amount
    FROM public.accounts
    LEFT JOIN public.investment_details details ON details.account_id = accounts.id
    WHERE accounts.user_id = profile
      AND accounts.goal_id = goal.id
      AND finance_internal.finance_is_investment(accounts.account_type);
    current_amount := current_amount + COALESCE((
      SELECT SUM(allocated_amount) FROM public.goal_account_allocations
      WHERE user_id = profile AND goal_account_allocations.goal_id = goal.id
    ), 0);
    IF current_amount < goal.target_amount THEN
      RAISE EXCEPTION 'Goal has not reached its target amount yet';
    END IF;
    UPDATE public.financial_goals
    SET status = 'completed',
        completion_date = CURRENT_DATE,
        final_progress_amount = current_amount,
        updated_at = now()
    WHERE id = goal.id AND user_id = profile;
  ELSIF action = 'archive' THEN
    UPDATE public.financial_goals
    SET status = 'archived', updated_at = now()
    WHERE id = v_goal_id AND user_id = profile AND status = 'completed';
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Only completed goals can be archived';
    END IF;
  ELSE
    RAISE EXCEPTION 'Unknown goal action';
  END IF;

  RETURN (SELECT to_jsonb(g) FROM public.financial_goals g WHERE g.id = v_goal_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.write_finance_allocation(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  action text := payload->>'action';
  allocation_id uuid := finance_internal.finance_uuid(COALESCE(payload->>'id', payload->>'allocationId'));
  v_goal_id uuid := finance_internal.finance_uuid(payload->>'goalId');
  v_account_id uuid := finance_internal.finance_uuid(payload->>'accountId');
  amount numeric := (payload->>'allocatedAmount')::numeric;
  balance numeric;
  other_total numeric;
  existing public.goal_account_allocations%ROWTYPE;
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));

  IF action = 'delete' THEN
    DELETE FROM public.goal_account_allocations
    WHERE id = allocation_id AND user_id = profile;
    RETURN jsonb_build_object('deleted', FOUND);
  END IF;

  IF action = 'update' THEN
    SELECT * INTO existing
    FROM public.goal_account_allocations
    WHERE id = allocation_id AND user_id = profile
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Allocation not found or access denied';
    END IF;
    IF payload ? 'accountId'
       AND finance_internal.finance_uuid(payload->>'accountId') IS DISTINCT FROM existing.account_id THEN
      RAISE EXCEPTION 'An allocation cannot be moved to another account';
    END IF;
    IF payload ? 'goalId'
       AND finance_internal.finance_uuid(payload->>'goalId') IS DISTINCT FROM existing.goal_id THEN
      RAISE EXCEPTION 'An allocation cannot be moved to another goal';
    END IF;

    v_account_id := existing.account_id;
    v_goal_id := existing.goal_id;
    IF NOT (payload ? 'allocatedAmount') THEN
      amount := existing.allocated_amount;
    END IF;
    IF amount IS NULL OR amount <= 0 THEN
      RAISE EXCEPTION 'Allocated amount must be a positive number';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.financial_goals WHERE id = v_goal_id AND user_id = profile
    ) THEN
      RAISE EXCEPTION 'Goal not found or access denied';
    END IF;
    SELECT current_balance INTO balance
    FROM public.accounts
    WHERE id = v_account_id
      AND user_id = profile
      AND finance_internal.finance_is_liquid(account_type);
    IF balance IS NULL THEN
      RAISE EXCEPTION 'Only bank and cash accounts can be allocated to goals';
    END IF;
    -- A reduction may stay above a balance
    -- that has already fallen. An increase must fit the stored account.
    IF amount > existing.allocated_amount THEN
      SELECT COALESCE(SUM(allocated_amount), 0) INTO other_total
      FROM public.goal_account_allocations
      WHERE account_id = v_account_id AND user_id = profile AND id <> existing.id;
      IF amount > balance OR other_total + amount > balance THEN
        RAISE EXCEPTION 'Total allocations across all goals cannot exceed the account balance';
      END IF;
    END IF;

    UPDATE public.goal_account_allocations
    SET allocated_amount = amount,
        notes = CASE WHEN payload ? 'notes' THEN btrim(COALESCE(payload->>'notes', '')) ELSE notes END,
        updated_at = now()
    WHERE id = existing.id AND user_id = profile;

    RETURN (SELECT to_jsonb(a) FROM public.goal_account_allocations a WHERE a.id = existing.id);
  END IF;

  IF action <> 'create' THEN
    RAISE EXCEPTION 'Unknown allocation action';
  END IF;

  IF amount IS NULL OR amount <= 0 THEN
    RAISE EXCEPTION 'Allocated amount must be a positive number';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.financial_goals WHERE id = v_goal_id AND user_id = profile) THEN
    RAISE EXCEPTION 'Goal not found or access denied';
  END IF;
  SELECT current_balance INTO balance
  FROM public.accounts
  WHERE id = v_account_id
    AND user_id = profile
    AND finance_internal.finance_is_liquid(account_type);
  IF balance IS NULL THEN
    RAISE EXCEPTION 'Only bank and cash accounts can be allocated to goals';
  END IF;
  SELECT COALESCE(SUM(allocated_amount), 0) INTO other_total
  FROM public.goal_account_allocations
  WHERE account_id = v_account_id AND user_id = profile AND id IS DISTINCT FROM allocation_id;
  IF amount > balance OR other_total + amount > balance THEN
    RAISE EXCEPTION 'Total allocations across all goals cannot exceed the account balance';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.goal_account_allocations
    WHERE goal_id = v_goal_id AND account_id = v_account_id
  ) THEN
    RAISE EXCEPTION 'This account is already allocated to this goal — edit the existing allocation';
  END IF;
  allocation_id := gen_random_uuid();
  INSERT INTO public.goal_account_allocations (
    id, user_id, goal_id, account_id, allocated_amount, notes, created_at, updated_at
  ) VALUES (
    allocation_id, profile, v_goal_id, v_account_id, amount, btrim(COALESCE(payload->>'notes', '')), now(), now()
  );

  RETURN (SELECT to_jsonb(a) FROM public.goal_account_allocations a WHERE a.id = allocation_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.write_finance_obligation(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  profile uuid;
  action text := payload->>'action';
  obligation_id uuid := finance_internal.finance_uuid(COALESCE(payload->>'id', payload->>'obligationId'));
  v_frequency text := payload->>'frequency';
BEGIN
  profile := finance_internal.require_profile(finance_internal.finance_uuid(payload->>'userId'));

  IF action = 'delete' THEN
    DELETE FROM public.obligations WHERE id = obligation_id AND user_id = profile;
    RETURN jsonb_build_object('deleted', FOUND);
  END IF;

  IF action = 'create' THEN
    IF btrim(COALESCE(payload->>'name', '')) = '' THEN
      RAISE EXCEPTION 'Obligation name is required';
    END IF;
    IF COALESCE((payload->>'amount')::numeric, 0) <= 0 THEN
      RAISE EXCEPTION 'Amount must be greater than zero';
    END IF;
    IF v_frequency IS NULL OR v_frequency NOT IN ('rent', 'insurance', 'emi', 'sip', 'rd_contribution', 'credit_card_payment', 'other') THEN
      RAISE EXCEPTION 'Invalid obligation type';
    END IF;
    obligation_id := gen_random_uuid();
    INSERT INTO public.obligations (
      id, user_id, name, amount, due_date, frequency, notes, is_active, created_at, updated_at
    ) VALUES (
      obligation_id, profile, btrim(payload->>'name'), (payload->>'amount')::numeric,
      (payload->>'dueDate')::date, v_frequency, COALESCE(payload->>'notes', ''),
      COALESCE((payload->>'isActive')::boolean, true), now(), now()
    );
  ELSIF action = 'update' THEN
    IF payload ? 'amount' AND COALESCE((payload->>'amount')::numeric, 0) <= 0 THEN
      RAISE EXCEPTION 'Amount must be greater than zero';
    END IF;
    IF payload ? 'frequency' AND payload->>'frequency' NOT IN (
      'rent', 'insurance', 'emi', 'sip', 'rd_contribution', 'credit_card_payment', 'other'
    ) THEN
      RAISE EXCEPTION 'Invalid obligation type';
    END IF;
    UPDATE public.obligations
    SET name = COALESCE(NULLIF(btrim(payload->>'name'), ''), name),
        amount = COALESCE((payload->>'amount')::numeric, amount),
        due_date = COALESCE(NULLIF(payload->>'dueDate', '')::date, due_date),
        frequency = COALESCE(payload->>'frequency', frequency),
        notes = CASE WHEN payload ? 'notes' THEN COALESCE(payload->>'notes', '') ELSE notes END,
        is_active = CASE WHEN payload ? 'isActive' THEN (payload->>'isActive')::boolean ELSE is_active END,
        updated_at = now()
    WHERE id = obligation_id AND user_id = profile;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Obligation is not available in this session';
    END IF;
  ELSE
    RAISE EXCEPTION 'Unknown obligation action';
  END IF;

  RETURN (SELECT to_jsonb(o) FROM public.obligations o WHERE o.id = obligation_id);
END;
$$;

REVOKE ALL ON FUNCTION finance_internal.require_profile(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.assert_ledger_caller() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.finance_uuid(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.adjust_owned_balance(uuid, uuid, numeric) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.apply_finance_balance(uuid, text, numeric, uuid, uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.remove_owned_account(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.finance_is_liquid(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.finance_is_investment(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.finance_is_bank(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION finance_internal.finance_funding_amount(text, numeric, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_finance_transaction(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_finance_transaction(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_finance_transaction(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_finance_account(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_finance_account(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_opening_balance(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_finance_account(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_investment_transaction(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mark_investment_matured(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.settle_matured_investment(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reconcile_finance_account(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.upsert_finance_budget(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_finance_budget(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.copy_finance_budgets(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.save_finance_preferences(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.write_finance_category(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.write_finance_goal(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.write_finance_allocation(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.write_finance_obligation(jsonb) FROM PUBLIC, anon;

-- authenticated keeps EXECUTE because the public functions are SECURITY INVOKER.
-- adjust_owned_balance, apply_finance_balance, and remove_owned_account reject a call
-- that did not first resolve the session profile in the same transaction.
GRANT EXECUTE ON FUNCTION finance_internal.require_profile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.assert_ledger_caller() TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.finance_uuid(text) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.adjust_owned_balance(uuid, uuid, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.apply_finance_balance(uuid, text, numeric, uuid, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.remove_owned_account(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.finance_is_liquid(text) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.finance_is_investment(text) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.finance_is_bank(text) TO authenticated;
GRANT EXECUTE ON FUNCTION finance_internal.finance_funding_amount(text, numeric, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_finance_transaction(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_finance_transaction(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_finance_transaction(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_finance_account(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_finance_account(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_opening_balance(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_finance_account(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_investment_transaction(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_investment_matured(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.settle_matured_investment(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_finance_account(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_finance_budget(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_finance_budget(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.copy_finance_budgets(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_finance_preferences(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.write_finance_category(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.write_finance_goal(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.write_finance_allocation(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.write_finance_obligation(jsonb) TO authenticated;
