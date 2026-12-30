-- Add credit_card_payment to allowed transaction types (bank → credit card payment)

ALTER TABLE public.transactions
  DROP CONSTRAINT IF EXISTS transactions_type_check;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_type_check
  CHECK (type IN (
    'income', 'expense', 'transfer',
    'withdrawal', 'deposit', 'credit_card_payment', 'investment'
  ));
