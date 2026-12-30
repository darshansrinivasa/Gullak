import {
  fetchBudgetDashboard as webFetchBudgetDashboard,
  fetchBudgets,
  listBudgetMonths as webListBudgetMonths,
} from '../platform/web/financeReads.js'
import {
  copyBudgets as webCopyBudgets,
  deleteBudget as webDeleteBudget,
  upsertBudget as webUpsertBudget,
} from '../platform/web/financeWrites.js'

export async function fetchBudgetsByUserId(userId, { month, year } = {}) {
  if (!month || !year) {
    throw new Error('month and year are required for fetchBudgetsByUserId')
  }
  return fetchBudgets(userId, { month, year })
}

export async function fetchBudgetDashboard(userId, month, year) {
  return webFetchBudgetDashboard(userId, month, year)
}

export async function upsertBudget(payload) {
  return webUpsertBudget(payload)
}

export async function deleteBudget(budgetId, userId) {
  return webDeleteBudget(budgetId, userId)
}

export async function listBudgetMonths(userId) {
  return webListBudgetMonths(userId)
}

export async function copyBudgets(payload) {
  return webCopyBudgets(payload)
}
