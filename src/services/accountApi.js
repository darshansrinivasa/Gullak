import {
  accountHasTransactions as webAccountHasTransactions,
  fetchAccounts,
  fetchTotalBalance as webFetchTotalBalance,
  fetchWealthSummary as webFetchWealthSummary,
} from '../platform/web/financeReads.js'
import {
  createAccount as webCreateAccount,
  deleteAccount as webDeleteAccount,
  markInvestmentMatured as webMarkInvestmentMatured,
  settleMaturedInvestment as webSettleMaturedInvestment,
  updateAccount as webUpdateAccount,
  updateOpeningBalance as webUpdateOpeningBalance,
} from '../platform/web/financeWrites.js'

export async function fetchAccountsByUserId(userId) {
  return fetchAccounts(userId)
}

export async function createAccount(payload) {
  return webCreateAccount(payload)
}

export async function updateAccount(accountId, updates) {
  return webUpdateAccount(accountId, updates)
}

export async function updateOpeningBalance(accountId, openingBalance) {
  return webUpdateOpeningBalance(accountId, openingBalance)
}

export async function accountHasTransactions(accountId) {
  return webAccountHasTransactions(accountId)
}

export async function deleteAccount(accountId) {
  return webDeleteAccount(accountId)
}

export async function fetchTotalBalance(userId) {
  return webFetchTotalBalance(userId)
}

export async function fetchWealthSummary(userId) {
  return webFetchWealthSummary(userId)
}

export async function markInvestmentMatured(accountId, userId) {
  return webMarkInvestmentMatured(accountId, userId)
}

export async function settleMaturedInvestment(accountId, userId, destinationAccountId) {
  return webSettleMaturedInvestment(accountId, userId, destinationAccountId)
}
