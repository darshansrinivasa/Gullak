/**
 * Client-side transaction validation and balance checks.
 * Expenses and account movements may proceed with negative balance after confirmation.
 */

import { parseAmountExpression } from './amountExpression'
import {
  isAccountMovementType,
  isInvestmentTransactionType,
} from './accountMovement'
import { getMovementAccountTypeWarnings } from './transactionAccountSelection'
import { isLiabilityAccountType } from '@shared/runtime/accountClassification.js'

export function validateTransactionForm(form) {
  if (isAccountMovementType(form.type)) {
    return validateMovementForm(form)
  }

  const errors = {}

  if (!form.accountId) {
    errors.accountId = 'Select an account'
  }

  if (!form.type) {
    errors.type = 'Select a transaction type'
  }

  if (!form.groupId) {
    errors.groupId = 'Select a group'
  }

  if (!form.categoryId) {
    errors.categoryId = 'Select a category'
  }

  const amountResult = parseAmountExpression(form.amount)
  const amount = amountResult.value
  if (!amountResult.valid || amount === null) {
    errors.amount = amountResult.error ?? 'Enter an amount greater than zero'
  } else if (amount <= 0) {
    errors.amount = 'Enter an amount greater than zero'
  }

  if (!form.date) {
    errors.date = 'Select a date'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    amount: amount ?? Number.NaN,
    warnings: [],
  }
}

export function validateMovementForm(form) {
  const errors = {}

  if (!form.type || !isAccountMovementType(form.type)) {
    errors.type = 'Select a valid movement type'
  }

  if (!form.sourceAccountId) {
    errors.sourceAccountId = 'Select a source account'
  }

  if (!form.destinationAccountId) {
    errors.destinationAccountId = 'Select a destination account'
  }

  if (
    form.sourceAccountId &&
    form.destinationAccountId &&
    form.sourceAccountId === form.destinationAccountId
  ) {
    errors.destinationAccountId = 'Destination must differ from source'
  }

  const amountResult = parseAmountExpression(form.amount)
  const amount = amountResult.value
  if (!amountResult.valid || amount === null) {
    errors.amount = amountResult.error ?? 'Enter an amount greater than zero'
  } else if (amount <= 0) {
    errors.amount = 'Enter an amount greater than zero'
  }

  if (!form.date) {
    errors.date = 'Select a date'
  }

  const warnings =
    form._sourceAccount && form._destAccount
      ? getMovementAccountTypeWarnings(
          form.type,
          form._sourceAccount,
          form._destAccount,
        )
      : []

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    amount: amount ?? Number.NaN,
    warnings,
  }
}

/**
 * Balance available for a new/edited expense or movement after reverting the in-flight edit.
 */
function computeAccountBalance(account, editingTransaction, role) {
  let balance = Number(account.currentBalance) || 0

  if (!editingTransaction) return balance

  const editAmount = Number(editingTransaction.amount) || 0

  if (
    isAccountMovementType(editingTransaction.type) ||
    isInvestmentTransactionType(editingTransaction.type)
  ) {
    if (
      role === 'source' &&
      editingTransaction.sourceAccountId === account.id
    ) {
      balance += editAmount
    }
    if (
      role === 'destination' &&
      editingTransaction.destinationAccountId === account.id
    ) {
      balance -= editAmount
    }
    return balance
  }

  if (editingTransaction.accountId !== account.id) {
    return balance
  }

  if (editingTransaction.type === 'income') {
    balance -= editAmount
  } else if (editingTransaction.type === 'expense') {
    balance += editAmount
  }

  return balance
}

export function getAvailableBalance(
  account,
  editingTransaction,
  { role } = {},
) {
  if (!account) return 0

  const balance = computeAccountBalance(account, editingTransaction, role)

  // Credit cards: "available" is remaining credit (limit - outstanding), where
  // outstanding is the negative balance. With no limit set, treat as unlimited.
  if (isLiabilityAccountType(account.accountType)) {
    const limit = account.creditLimit
    if (limit == null) return Number.POSITIVE_INFINITY
    return (Number(limit) || 0) + balance
  }

  return balance
}

/**
 * Whether an expense or movement should trigger the insufficient-balance warning.
 */
export function shouldWarnInsufficientBalance({
  type,
  amount,
  account,
  editingTransaction,
}) {
  const isMovement = isAccountMovementType(type)
  const isInvestment = isInvestmentTransactionType(type)
  if ((type !== 'expense' && !isMovement && !isInvestment) || !account)
    return false

  const expenseAmount = Number(amount) || 0
  if (expenseAmount <= 0) return false

  const role = isMovement || isInvestment ? 'source' : undefined
  const available = getAvailableBalance(account, editingTransaction, { role })

  return available === 0 || expenseAmount > available
}

export function getBalanceWarningMessage(
  account,
  amount,
  editingTransaction,
  type,
) {
  const isMovement = isAccountMovementType(type)
  const isInvestment = isInvestmentTransactionType(type)
  const role = isMovement || isInvestment ? 'source' : undefined
  const available = getAvailableBalance(account, editingTransaction, { role })
  const expenseAmount = Number(amount) || 0

  if (available === 0 || expenseAmount > available) {
    if (type === 'withdrawal') {
      return 'The bank account does not have enough balance for this withdrawal.'
    }
    if (type === 'deposit') {
      return 'The cash or wallet account does not have enough balance for this deposit.'
    }
    if (type === 'credit_card_payment') {
      return 'The bank account does not have enough balance for this credit card payment.'
    }
    if (type === 'investment') {
      return 'The source account does not have enough balance for this investment.'
    }
    if (isMovement) {
      return 'The source account does not have enough balance for this movement.'
    }
    return 'This account does not have enough balance.'
  }

  return 'This account does not have enough balance.'
}
