/**
 * Account type labels — values must match @shared/runtime/accountClassification.js
 */
import {
  INVESTMENT_ACCOUNT_TYPES,
  LIQUID_ACCOUNT_TYPES,
  LIABILITY_ACCOUNT_TYPES,
} from '@shared/runtime/accountClassification.js'

export const LIQUID_ACCOUNT_TYPE_OPTIONS = [
  { value: 'savings', label: 'Savings Account' },
  { value: 'salary', label: 'Salary Account' },
  { value: 'cash', label: 'Cash' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'upi', label: 'UPI' },
  { value: 'other', label: 'Other' },
]

export const INVESTMENT_ACCOUNT_TYPE_OPTIONS = [
  { value: 'stocks', label: 'Stocks' },
  { value: 'mutual_fund', label: 'Mutual Fund' },
  { value: 'fd', label: 'Fixed Deposit (FD)' },
  { value: 'rd', label: 'Recurring Deposit (RD)' },
  { value: 'gold', label: 'Gold' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'retirement', label: 'Retirement' },
  { value: 'other_investment', label: 'Other Investment' },
]

export const LIABILITY_ACCOUNT_TYPE_OPTIONS = [
  { value: 'credit_card', label: 'Credit Card' },
]

/** All types for generic selects */
export const ACCOUNT_TYPES = [
  ...LIQUID_ACCOUNT_TYPE_OPTIONS,
  ...INVESTMENT_ACCOUNT_TYPE_OPTIONS,
  ...LIABILITY_ACCOUNT_TYPE_OPTIONS,
]

const labelByValue = Object.fromEntries(
  ACCOUNT_TYPES.map((t) => [t.value, t.label]),
)

const legacyLabels = {
  checking: 'Checking',
  credit: 'Credit Card',
  investment: 'Investment',
  /** Legacy type — use Goals for emergency savings, not new holdings */
  emergency_fund: 'Emergency Fund (legacy)',
}

export function getAccountTypeLabel(value) {
  return labelByValue[value] ?? legacyLabels[value] ?? value
}

export function getAccountTypesForContext(context) {
  if (context === 'investment') return INVESTMENT_ACCOUNT_TYPE_OPTIONS
  if (context === 'liquid') {
    return [...LIQUID_ACCOUNT_TYPE_OPTIONS, ...LIABILITY_ACCOUNT_TYPE_OPTIONS]
  }
  return ACCOUNT_TYPES
}

export {
  LIQUID_ACCOUNT_TYPES,
  INVESTMENT_ACCOUNT_TYPES,
  LIABILITY_ACCOUNT_TYPES,
}
