/**
 * Account lists for transaction forms — driven by accountClassification only.
 * Add new investment types in @shared/runtime/accountClassification.js; no changes needed here.
 */

import {
  filterBankOperationalAccounts,
  filterCashAccounts,
  filterCreditCardAccounts,
  filterInvestmentAccounts,
  filterOperationalAccounts,
  isBankOperationalAccount,
  isCashAccount,
  isLiabilityAccountType,
  isOperationalAccount,
} from '@shared/runtime/accountClassification.js'
/** Aligned with accountMovement.js */
const ACCOUNT_MOVEMENT_TYPES = [
  'transfer',
  'withdrawal',
  'deposit',
  'credit_card_payment',
]

/** Forms preselect the first account, so the user's default goes first. */
export function putDefaultAccountFirst(accounts = [], defaultAccountId) {
  const chosen = accounts.find((a) => a.id === defaultAccountId)
  return chosen ? [chosen, ...accounts.filter((a) => a !== chosen)] : accounts
}

export {
  filterOperationalAccounts as getOperationalAccounts,
  filterCashAccounts as getCashAccounts,
  filterInvestmentAccounts as getInvestmentAccounts,
  filterBankOperationalAccounts as getBankOperationalAccounts,
  filterCreditCardAccounts as getCreditCardAccounts,
}

/** Income & expense — money in/out of day-to-day accounts */
export function getIncomeExpenseAccounts(accounts) {
  return filterOperationalAccounts(accounts)
}

/** Transfer — any operational account to any other operational account */
export function getTransferAccounts(accounts) {
  return filterOperationalAccounts(accounts)
}

/** Investment funding — bank-like operational sources only (no cash, no credit, no holdings) */
export function getInvestmentFundingAccounts(accounts) {
  return filterBankOperationalAccounts(accounts)
}

/** Withdrawal: bank → cash */
export function getWithdrawalSourceAccounts(accounts) {
  return filterBankOperationalAccounts(accounts)
}

export function getWithdrawalDestinationAccounts(accounts) {
  return filterCashAccounts(accounts)
}

/** Deposit: cash → bank */
export function getDepositSourceAccounts(accounts) {
  return filterCashAccounts(accounts)
}

export function getDepositDestinationAccounts(accounts) {
  return filterBankOperationalAccounts(accounts)
}

/** Credit card payment: bank → credit card */
export function getCreditCardPaymentSourceAccounts(accounts) {
  return filterBankOperationalAccounts(accounts)
}

export function getCreditCardPaymentDestinationAccounts(accounts) {
  return filterCreditCardAccounts(accounts)
}

export function getMovementSourceAccounts(type, accounts) {
  switch (type) {
    case 'withdrawal':
      return getWithdrawalSourceAccounts(accounts)
    case 'deposit':
      return getDepositSourceAccounts(accounts)
    case 'credit_card_payment':
      return getCreditCardPaymentSourceAccounts(accounts)
    default:
      return getTransferAccounts(accounts)
  }
}

export function getMovementDestinationAccounts(type, accounts) {
  switch (type) {
    case 'withdrawal':
      return getWithdrawalDestinationAccounts(accounts)
    case 'deposit':
      return getDepositDestinationAccounts(accounts)
    case 'credit_card_payment':
      return getCreditCardPaymentDestinationAccounts(accounts)
    default:
      return getTransferAccounts(accounts)
  }
}

/**
 * Accounts allowed for a transaction type (and optional movement role).
 * @param {'income'|'expense'|'transfer'|'withdrawal'|'deposit'|'credit_card_payment'|'investment'} transactionType
 * @param {object[]} accounts
 * @param {{ role?: 'source'|'destination'|'single' }} [options]
 */
export function getAccountsForTransactionType(
  transactionType,
  accounts,
  options = {},
) {
  const { role = 'single' } = options

  if (transactionType === 'income' || transactionType === 'expense') {
    return getIncomeExpenseAccounts(accounts)
  }

  if (transactionType === 'investment') {
    return getInvestmentFundingAccounts(accounts)
  }

  if (ACCOUNT_MOVEMENT_TYPES.includes(transactionType)) {
    if (role === 'source') {
      return getMovementSourceAccounts(transactionType, accounts)
    }
    if (role === 'destination') {
      return getMovementDestinationAccounts(transactionType, accounts)
    }
    return getTransferAccounts(accounts)
  }

  return filterOperationalAccounts(accounts)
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

export function getMovementAccountTypeWarnings(
  type,
  sourceAccount,
  destAccount,
) {
  const warnings = []
  if (!sourceAccount || !destAccount) return warnings

  if (type === 'withdrawal') {
    if (!isBankOperationalAccount(sourceAccount)) {
      warnings.push(
        'Withdrawals are usually from a bank account (savings, salary, etc.)',
      )
    }
    if (!isCashAccount(destAccount)) {
      warnings.push('Withdrawals usually go to cash, wallet, or UPI accounts')
    }
  }

  if (type === 'deposit') {
    if (!isCashAccount(sourceAccount)) {
      warnings.push('Deposits are usually from cash, wallet, or UPI accounts')
    }
    if (!isBankOperationalAccount(destAccount)) {
      warnings.push(
        'Deposits usually go to a bank account (savings, salary, etc.)',
      )
    }
  }

  if (type === 'transfer') {
    if (
      !isOperationalAccount(sourceAccount) ||
      !isOperationalAccount(destAccount)
    ) {
      warnings.push('Transfers are only between operational accounts')
    }
  }

  if (type === 'credit_card_payment') {
    if (!isBankOperationalAccount(sourceAccount)) {
      warnings.push(
        'Credit card payments are usually from a bank account (savings, salary, etc.)',
      )
    }
    if (!isLiabilityAccountType(destAccount.accountType)) {
      warnings.push('Credit card payments must go to a credit card account')
    }
  }

  return warnings
}
