import { supabase } from '../../lib/supabaseClient'
import {
  ACCOUNT_GROUPS,
  getAccountGroup,
  isInvestmentAccountType,
} from '../../../shared/runtime/accountClassification.js'
import { DEFAULT_USER_PREFERENCES } from '../../data/preferences/defaults.js'
import { getInvestmentAccountValue } from '../../utils/investmentAccountValue.js'
import { resolveDateRange } from '../../utils/reports/reportFilters.js'
import {
  aggregateActualSpentByCategoryIdFromTransactions,
  buildBudgetDashboardFromReads,
  monthDateRange,
} from '../../utils/reports/budgetAnalytics.js'
import { fetchCloudProfile } from './fetchCloudProfile.js'
import {
  mapCloudAccount,
  mapCloudBudget,
  mapCloudCategory,
  mapCloudGoal,
  mapCloudGroup,
  mapCloudInvestmentDetails,
  mapCloudNetWorth,
  mapCloudObligation,
  mapCloudReconciliation,
  mapCloudTransaction,
} from './mapCloudRows.js'
import { selectOwned } from './selectOwned.js'

const COLUMNS = {
  accounts:
    'id, user_id, account_name, provider_name, account_type, current_balance, opening_balance, credit_limit, include_in_total, notes, goal_id, category_id, investment_status, created_at, updated_at',
  transactions:
    'id, user_id, type, source_account_id, destination_account_id, category, category_id, amount, note, transaction_date, created_at, investment_id',
  categories:
    'id, user_id, name, type, icon, color, group_name, group_id, is_system, is_active, created_at',
  categoryGroups: 'id, user_id, type, name, is_system, is_active, created_at',
  budgets:
    'id, user_id, category_id, monthly_limit, warning_threshold, threshold_enabled, month, year, created_at',
  investmentDetails:
    'account_id, user_id, detail_type, linked_bank_account_id, metadata, created_at, updated_at',
  reconciliations:
    'id, account_id, user_id, old_balance, actual_balance, difference, reason, created_at',
  netWorth: 'id, user_id, snapshot_date, net_worth',
  preferences: 'user_id, setting_key, setting_value',
  goals:
    'id, user_id, name, target_amount, target_date, notes, status, completion_date, final_progress_amount, created_at, updated_at',
  allocations:
    'id, user_id, goal_id, account_id, allocated_amount, notes, created_at, updated_at',
  obligations:
    'id, user_id, name, amount, due_date, frequency, notes, is_active, created_at, updated_at',
}

let snapshot = null
let inflight = null
let generation = 0

export function clearFinanceSnapshot() {
  generation += 1
  snapshot = null
  inflight = null
}

export async function reloadFinanceSnapshot() {
  clearFinanceSnapshot()
  return loadFinanceSnapshot()
}

export function getLoadedFinanceCounts() {
  return snapshot?.counts ?? null
}

function requireSnapshot(userId) {
  if (!snapshot) {
    throw new Error('Your data is not loaded.')
  }
  if (userId && userId !== snapshot.profileId) {
    throw new Error('This profile is not available in this session.')
  }
  return snapshot
}

function requireOwnedAccount(accountId) {
  const data = requireSnapshot()
  const account = data.accounts.find((row) => row.id === accountId)
  if (!account) {
    throw new Error('That account is not available in this session.')
  }
  return { data, account }
}

export async function resolveSessionProfile() {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user?.id) {
    throw new Error('Your session has expired. Sign in again.')
  }

  const profile = await fetchCloudProfile(data.user.id)
  if (!profile) {
    throw new Error('No finance profile is linked to this Google account.')
  }
  return profile
}

function attachInvestmentDetails(accounts, details) {
  const byAccountId = new Map(details.map((detail) => [detail.accountId, detail]))
  return accounts.map((account) => {
    if (!isInvestmentAccountType(account.accountType)) return account
    return {
      ...account,
      investmentDetails: byAccountId.get(account.id) ?? null,
    }
  })
}

function buildWealth(accounts) {
  let cashAvailable = 0
  let totalInvestments = 0
  let stocksTotal = 0
  let fdTotal = 0
  let rdTotal = 0
  let netWorth = 0

  for (const account of accounts) {
    if (!account.includeInTotal) continue
    if (isInvestmentAccountType(account.accountType) && account.investmentStatus === 'closed') {
      continue
    }

    const balance = getInvestmentAccountValue(account)
    netWorth += balance

    const group = getAccountGroup(account.accountType)
    if (group === ACCOUNT_GROUPS.LIQUID) {
      cashAvailable += balance
    } else if (group === ACCOUNT_GROUPS.INVESTMENT) {
      totalInvestments += balance
      if (account.accountType === 'stocks') stocksTotal += balance
      if (account.accountType === 'fd') fdTotal += balance
      if (account.accountType === 'rd') rdTotal += balance
    }
  }

  return { cashAvailable, totalInvestments, stocksTotal, fdTotal, rdTotal, netWorth }
}

function totalBalance(accounts) {
  return accounts.reduce((sum, account) => {
    if (!account.includeInTotal) return sum
    if (isInvestmentAccountType(account.accountType) && account.investmentStatus === 'closed') {
      return sum
    }
    return sum + getInvestmentAccountValue(account)
  }, 0)
}

function goalSummariesFrom(data) {
  const investmentByGoal = new Map()
  const linkedCount = new Map()
  for (const account of data.accounts) {
    if (!account.goalId || !isInvestmentAccountType(account.accountType)) continue
    const value = getInvestmentAccountValue(account)
    investmentByGoal.set(account.goalId, (investmentByGoal.get(account.goalId) ?? 0) + value)
    linkedCount.set(account.goalId, (linkedCount.get(account.goalId) ?? 0) + 1)
  }

  const accountNames = new Map(data.accounts.map((a) => [a.id, a.accountName]))
  const allocationsByGoal = new Map()
  const allocatedByGoal = new Map()
  for (const allocation of data.allocations ?? []) {
    const list = allocationsByGoal.get(allocation.goalId) ?? []
    list.push({ ...allocation, accountName: accountNames.get(allocation.accountId) ?? '' })
    allocationsByGoal.set(allocation.goalId, list)
    allocatedByGoal.set(
      allocation.goalId,
      (allocatedByGoal.get(allocation.goalId) ?? 0) + allocation.allocatedAmount,
    )
  }

  return data.goals.map((goal) => {
    const investmentAmount = investmentByGoal.get(goal.id) ?? 0
    const allocatedAmount = allocatedByGoal.get(goal.id) ?? 0
    const current = investmentAmount + allocatedAmount
    const target = Math.max(0, Number(goal.targetAmount) || 0)
    const safeCurrent = Math.max(0, current)
    return {
      ...goal,
      investmentAmount,
      allocatedAmount,
      currentAmount: safeCurrent,
      linkedCount: linkedCount.get(goal.id) ?? 0,
      allocationCount: (allocationsByGoal.get(goal.id) ?? []).length,
      allocations: allocationsByGoal.get(goal.id) ?? [],
      progressPercent: target > 0 ? Math.min(100, (safeCurrent / target) * 100) : 0,
      remainingAmount: Math.max(0, target - safeCurrent),
    }
  })
}

function emptyGoalDashboard() {
  return {
    totalGoals: 0,
    topGoals: [],
    closestToCompletion: null,
    needsFunding: null,
  }
}

async function buildSnapshot() {
  const profile = await resolveSessionProfile()
  const profileId = profile.id

  const [
    accountRows,
    transactionRows,
    categoryRows,
    groupRows,
    budgetRows,
    detailRows,
    reconciliationRows,
    netWorthRows,
    preferenceRows,
    goalRows,
    allocationRows,
    obligationRows,
  ] = await Promise.all([
    selectOwned('accounts', COLUMNS.accounts, profileId, { column: 'created_at', ascending: true }),
    selectOwned('transactions', COLUMNS.transactions, profileId, { column: 'id', ascending: true }),
    selectOwned('categories', COLUMNS.categories, profileId, { column: 'name', ascending: true }),
    selectOwned('category_groups', COLUMNS.categoryGroups, profileId, { column: 'name', ascending: true }),
    selectOwned('budgets', COLUMNS.budgets, profileId, { column: 'created_at', ascending: true }),
    selectOwned('investment_details', COLUMNS.investmentDetails, profileId, {
      column: 'account_id',
      ascending: true,
    }),
    selectOwned('account_reconciliation', COLUMNS.reconciliations, profileId, {
      column: 'created_at',
      ascending: false,
    }),
    selectOwned('net_worth_history', COLUMNS.netWorth, profileId, {
      column: 'snapshot_date',
      ascending: true,
    }),
    selectOwned('user_preferences', COLUMNS.preferences, profileId, {
      column: 'setting_key',
      ascending: true,
    }),
    selectOwned('financial_goals', COLUMNS.goals, profileId, { column: 'created_at', ascending: true }),
    selectOwned('goal_account_allocations', COLUMNS.allocations, profileId, {
      column: 'created_at',
      ascending: true,
    }),
    selectOwned('obligations', COLUMNS.obligations, profileId, { column: 'due_date', ascending: true }),
  ])

  const goals = goalRows.map(mapCloudGoal)
  const allocations = allocationRows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    goalId: row.goal_id,
    accountId: row.account_id,
    allocatedAmount: Number(row.allocated_amount) || 0,
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))
  const goalNames = new Map(goals.map((goal) => [goal.id, goal.name]))
  const categories = categoryRows
    .map(mapCloudCategory)
    .sort((a, b) => a.groupName.localeCompare(b.groupName) || a.name.localeCompare(b.name))
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]))
  const details = detailRows.map(mapCloudInvestmentDetails)
  const accounts = attachInvestmentDetails(
    accountRows.map((row) => mapCloudAccount(row, goalNames.get(row.goal_id) ?? null)),
    details,
  )
  const accountNameById = new Map(accounts.map((account) => [account.id, account.accountName]))
  const transactions = transactionRows
    .map((row) =>
      mapCloudTransaction(
        row,
        row.category_id ? categoryNameById.get(row.category_id) : null,
        row.investment_id ? accountNameById.get(row.investment_id) : null,
      ),
    )
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1
      if (a.created_at === b.created_at) return 0
      return a.created_at < b.created_at ? 1 : -1
    })

  const preferences = { ...DEFAULT_USER_PREFERENCES }
  for (const row of preferenceRows) {
    preferences[row.setting_key] = row.setting_value
  }

  return {
    profileId,
    profile,
    accounts,
    transactions,
    categories,
    groups: groupRows
      .map(mapCloudGroup)
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)),
    budgets: budgetRows.map(mapCloudBudget),
    investmentDetails: details,
    reconciliations: reconciliationRows.map(mapCloudReconciliation),
    netWorth: netWorthRows.map(mapCloudNetWorth),
    preferences,
    preferenceRows,
    goals,
    allocations,
    obligations: obligationRows.map(mapCloudObligation),
    counts: {
      accounts: accountRows.length,
      transactions: transactionRows.length,
      categories: categoryRows.length,
      categoryGroups: groupRows.length,
      budgets: budgetRows.length,
      investmentDetails: detailRows.length,
      reconciliations: reconciliationRows.length,
      netWorthHistory: netWorthRows.length,
      preferences: preferenceRows.length,
      goals: goalRows.length,
      obligations: obligationRows.length,
    },
  }
}

export async function loadFinanceSnapshot() {
  if (snapshot) return snapshot
  const gen = generation
  if (!inflight) {
    inflight = buildSnapshot()
      .then((value) => {
        if (generation === gen) snapshot = value
        return value
      })
      .finally(() => {
        if (generation === gen) inflight = null
      })
  }
  return inflight
}

function filterByType(rows, { type, activeOnly = true } = {}) {
  return rows.filter((row) => {
    if (type === 'income' || type === 'expense') {
      if (row.type !== type) return false
    }
    if (activeOnly && !row.isActive) return false
    return true
  })
}

export async function fetchAccounts(userId) {
  return requireSnapshot(userId).accounts
}

export async function fetchTotalBalance(userId) {
  return totalBalance(requireSnapshot(userId).accounts)
}

export async function fetchWealthSummary(userId) {
  return buildWealth(requireSnapshot(userId).accounts)
}

export async function accountHasTransactions(accountId) {
  const { data } = requireOwnedAccount(accountId)
  return data.transactions.some(
    (transaction) =>
      transaction.sourceAccountId === accountId ||
      transaction.destinationAccountId === accountId ||
      transaction.investmentId === accountId,
  )
}

export async function fetchTransactions(userId) {
  return requireSnapshot(userId).transactions
}

export async function fetchCategories(userId, options = {}) {
  return filterByType(requireSnapshot(userId).categories, options)
}

export async function fetchCategoryGroups(userId, options = {}) {
  return filterByType(requireSnapshot(userId).groups, options)
}

export async function fetchBudgets(userId, { month, year } = {}) {
  if (!month || !year) {
    throw new Error('month and year are required for fetchBudgetsByUserId')
  }
  const monthNumber = Number(month)
  const yearNumber = Number(year)
  return requireSnapshot(userId).budgets.filter(
    (budget) => budget.month === monthNumber && budget.year === yearNumber,
  )
}

export async function fetchBudgetDashboard(userId, month, year) {
  const data = requireSnapshot(userId)
  const monthNumber = Number(month)
  const yearNumber = Number(year)
  const budgets = data.budgets.filter(
    (budget) => budget.month === monthNumber && budget.year === yearNumber,
  )
  const { startDate, endDate } = monthDateRange(monthNumber, yearNumber)
  const spent = aggregateActualSpentByCategoryIdFromTransactions(
    data.transactions,
    userId,
    startDate,
    endDate,
  )
  const dashboard = buildBudgetDashboardFromReads(
    budgets,
    data.categories,
    spent,
    monthNumber,
    yearNumber,
  )
  const budgetedCategoryIds = new Set(budgets.map((budget) => budget.categoryId))
  const unbudgetedRows = []
  let unbudgetedSpent = 0
  for (const [categoryId, amount] of Object.entries(spent)) {
    if (budgetedCategoryIds.has(categoryId) || amount <= 0) continue
    const category = data.categories.find((row) => row.id === categoryId)
    unbudgetedRows.push({
      categoryId,
      categoryName: category?.name ?? 'Unknown',
      color: category?.color ?? '',
      spent: amount,
    })
    unbudgetedSpent += amount
  }
  unbudgetedRows.sort((a, b) => b.spent - a.spent)

  return {
    ...dashboard,
    summary: {
      ...dashboard.summary,
      unbudgetedSpent,
      totalExpenses: dashboard.summary.totalSpent + unbudgetedSpent,
    },
    unbudgeted: {
      total: unbudgetedSpent,
      rows: unbudgetedRows,
    },
  }
}

export async function listBudgetMonths(userId) {
  const counts = new Map()
  for (const budget of requireSnapshot(userId).budgets) {
    const key = `${budget.year}-${budget.month}`
    const current = counts.get(key) ?? { month: budget.month, year: budget.year, count: 0 }
    current.count += 1
    counts.set(key, current)
  }
  return [...counts.values()].sort((a, b) => b.year - a.year || b.month - a.month)
}

export async function fetchGoalSummaries(userId) {
  return goalSummariesFrom(requireSnapshot(userId))
}

export async function fetchGoalsDashboardSnapshot(userId) {
  const summaries = goalSummariesFrom(requireSnapshot(userId)).filter((goal) => goal.status === 'active')
  if (!summaries.length) return emptyGoalDashboard()
  const sorted = [...summaries].sort((a, b) => b.progressPercent - a.progressPercent)
  return {
    totalGoals: summaries.length,
    topGoals: sorted.slice(0, 3),
    closestToCompletion: sorted.find((goal) => goal.targetAmount > 0 && goal.progressPercent < 100) ?? null,
    needsFunding:
      [...summaries]
        .filter((goal) => goal.targetAmount > 0 && goal.progressPercent < 100)
        .sort((a, b) => a.progressPercent - b.progressPercent)[0] ?? null,
  }
}

export async function fetchObligations(userId, { includeInactive = true } = {}) {
  const rows = requireSnapshot(userId).obligations
  const visible = includeInactive ? rows : rows.filter((row) => row.isActive)
  return [...visible].sort((a, b) => {
    if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1
    return a.name.localeCompare(b.name)
  })
}

function reconciliationsForAccount(accountId, limit = 50) {
  const { data } = requireOwnedAccount(accountId)
  const lim = Math.max(1, Math.min(500, Number(limit) || 50))
  return data.reconciliations
    .filter((row) => row.accountId === accountId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, lim)
}

export async function fetchReconciliationsByAccountId(accountId, options = {}) {
  if (options.userId) requireSnapshot(options.userId)
  return reconciliationsForAccount(accountId, options.limit ?? 50)
}

export async function fetchLatestReconciliation(accountId, options = {}) {
  if (options.userId) requireSnapshot(options.userId)
  return reconciliationsForAccount(accountId, 1)[0] ?? null
}

export async function fetchReconciliationCount(accountId, options = {}) {
  if (options.userId) requireSnapshot(options.userId)
  const { data } = requireOwnedAccount(accountId)
  return data.reconciliations.filter((row) => row.accountId === accountId).length
}

export async function fetchNetWorthHistory(userId, options = {}) {
  const rows = requireSnapshot(userId).netWorth.filter((row) => {
    if (options.startDate && row.snapshotDate < options.startDate) return false
    if (options.endDate && row.snapshotDate > options.endDate) return false
    return true
  })
  if (options.limit) return rows.slice(0, Number(options.limit))
  return rows
}

export async function fetchUserPreferences(userId) {
  return requireSnapshot(userId).preferences
}

export async function fetchAccountAnalyticsStats(userId, filters = {}) {
  const data = requireSnapshot(userId)
  const { startDate, endDate } = resolveDateRange({ ...filters, userId })
  return data.accounts.map((account) => {
    let income = 0
    let expense = 0
    let transactionCount = 0
    for (const transaction of data.transactions) {
      if (!transaction.date || transaction.date < startDate || transaction.date > endDate) continue
      const touches =
        transaction.sourceAccountId === account.id || transaction.destinationAccountId === account.id
      if (touches) transactionCount += 1
      if (transaction.type === 'income' && transaction.destinationAccountId === account.id) {
        income += Number(transaction.amount) || 0
      }
      if (transaction.type === 'expense' && transaction.sourceAccountId === account.id) {
        expense += Number(transaction.amount) || 0
      }
    }
    return { accountId: account.id, income, expense, transactionCount }
  })
}
