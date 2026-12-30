import { getAccountTypeLabel } from '../data/accountTypes'
import {
  getMovementDestinationAccounts,
  getMovementSourceAccounts,
  getMovementAccountTypeWarnings,
} from './transactionAccountSelection'

/** Must stay aligned with finance_internal.apply_finance_balance in supabase/migrations/007_finance_write_functions.sql */
export const ACCOUNT_MOVEMENT_TYPES = [
  'transfer',
  'withdrawal',
  'deposit',
  'credit_card_payment',
]

export const MOVEMENT_DISPLAY_LABELS = {
  transfer: 'Transfer',
  withdrawal: 'Cash Withdrawal',
  deposit: 'Cash Deposit',
  credit_card_payment: 'Credit Card Payment',
  investment: 'Investment',
}

export function isAccountMovementType(type) {
  return ACCOUNT_MOVEMENT_TYPES.includes(type)
}

export function isInvestmentTransactionType(type) {
  return type === 'investment'
}

export function isPairedBalanceTransactionType(type) {
  return isAccountMovementType(type) || isInvestmentTransactionType(type)
}

export function getMovementDisplayLabel(type) {
  return MOVEMENT_DISPLAY_LABELS[type] ?? type
}

export {
  getMovementSourceAccounts,
  getMovementDestinationAccounts,
  getMovementAccountTypeWarnings,
}

export function getMovementFieldLabels(type) {
  switch (type) {
    case 'withdrawal':
      return {
        source: 'From account (bank)',
        destination: 'To cash / wallet',
        hint: 'Move money from your bank into cash or a wallet',
      }
    case 'deposit':
      return {
        source: 'From cash / wallet',
        destination: 'To bank account',
        hint: 'Move money from cash or a wallet into your bank',
      }
    case 'credit_card_payment':
      return {
        source: 'From bank account',
        destination: 'To credit card',
        hint: 'Pay down your credit card balance from a bank account',
      }
    default:
      return {
        source: 'From account',
        destination: 'To account',
        hint: 'Move money between operational accounts',
      }
  }
}

export function formatAccountTypeBadge(account) {
  if (!account?.accountType) return null
  return getAccountTypeLabel(account.accountType)
}
