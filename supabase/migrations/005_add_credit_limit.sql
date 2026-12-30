-- Migration 005: accounts.credit_limit — credit card spending limit
-- Depends on: 003_finance_tables.sql
-- Nullable; only set for credit_card (liability) accounts.

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS credit_limit NUMERIC(19, 4);
