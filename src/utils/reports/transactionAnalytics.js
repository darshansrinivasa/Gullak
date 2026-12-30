import dayjs from 'dayjs'
import { resolveDateRange, normalizeTrendMonths } from './reportFilters.js'
import {
  summarizeIncomeExpenseTotals,
  buildFinancialSummary,
} from './incomeExpense.js'
import { mapIncomeExpenseTrendRows } from './incomeExpenseTrend.js'
import {
  buildMonthlyTrendMonthBuckets,
  buildMonthlyTrendsSeries,
} from './monthlyTrends.js'

const INCOME_EXPENSE_TYPES = ['income', 'expense']

const MONTHLY_TREND_INVESTMENT_ACCOUNT_TYPES = new Set([
  'stocks',
  'fd',
  'rd',
  'mutual_fund',
  'crypto',
  'gold',
  'other_investment',
])

const MONTHLY_TREND_INVESTMENT_IN_TYPES = new Set([
  'deposit',
  'transfer',
  'income',
  'investment',
])

const MONTHLY_TREND_INVESTMENT_OUT_TYPES = new Set([
  'withdrawal',
  'transfer',
  'expense',
])

function transactionDate(transaction) {
  return transaction.date ?? transaction.transaction_date ?? ''
}

/**
 * Filter transactions to match reportService buildTransactionWhere semantics.
 * @param {Array<Object>} transactions
 * @param {Object} filters
 * @param {{ incomeExpenseOnly?: boolean }} [options]
 */
export function filterTransactionsForReport(
  transactions = [],
  filters = {},
  { incomeExpenseOnly = true } = {},
) {
  const { startDate, endDate } = resolveDateRange(filters)
  const userId = filters.userId

  return transactions.filter((t) => {
    if (userId && t.userId !== userId) return false

    const date = transactionDate(t)
    if (!date || date < startDate || date > endDate) return false

    if (incomeExpenseOnly && !INCOME_EXPENSE_TYPES.includes(t.type))
      return false

    if (
      filters.transactionType &&
      INCOME_EXPENSE_TYPES.includes(filters.transactionType) &&
      t.type !== filters.transactionType
    ) {
      return false
    }

    if (filters.accountId) {
      const accountId = filters.accountId
      if (
        t.sourceAccountId !== accountId &&
        t.destinationAccountId !== accountId
      ) {
        return false
      }
    }

    return true
  })
}

/**
 * Sum income/expense totals for a filtered transaction set.
 * @param {Array<Object>} transactions
 * @param {Object} filters
 * @param {{ incomeExpenseOnly?: boolean }} [options]
 */
export function summarizeIncomeExpenseFromTransactions(
  transactions = [],
  filters = {},
  options = {},
) {
  const filtered = filterTransactionsForReport(transactions, filters, options)

  let income = 0
  let expense = 0
  for (const t of filtered) {
    const amount = Number(t.amount ?? 0) || 0
    if (t.type === 'income') income += amount
    if (t.type === 'expense') expense += amount
  }

  return summarizeIncomeExpenseTotals({
    income,
    expense,
    transactionCount: filtered.length,
  })
}

/**
 * Financial summary with prior-period comparison from transactions.
 * @param {Array<Object>} transactions
 * @param {Object} filters
 */
export function buildFinancialSummaryFromTransactions(
  transactions = [],
  filters = {},
) {
  const { startDate, endDate } = resolveDateRange(filters)
  const current = summarizeIncomeExpenseFromTransactions(transactions, filters)

  const rangeStart = dayjs(startDate)
  const rangeEnd = dayjs(endDate)
  const days = rangeEnd.diff(rangeStart, 'day') + 1
  const prevEnd = rangeStart.subtract(1, 'day')
  const prevStart = prevEnd.subtract(days - 1, 'day')

  const previous = summarizeIncomeExpenseFromTransactions(transactions, {
    ...filters,
    startDate: prevStart.format('YYYY-MM-DD'),
    endDate: prevEnd.format('YYYY-MM-DD'),
    month: undefined,
    year: undefined,
  })

  return buildFinancialSummary(current, previous, { startDate, endDate })
}

/**
 * Monthly income/expense trend from transactions.
 * @param {Array<Object>} transactions
 * @param {Object} filters
 */
export function aggregateIncomeExpenseTrendFromTransactions(
  transactions = [],
  filters = {},
) {
  const filtered = filterTransactionsForReport(transactions, filters)
  const byPeriod = new Map()

  for (const t of filtered) {
    const periodKey = transactionDate(t).slice(0, 7)
    if (!periodKey) continue

    const row = byPeriod.get(periodKey) ?? {
      period_key: periodKey,
      income: 0,
      expense: 0,
    }
    const amount = Number(t.amount ?? 0) || 0
    if (t.type === 'income') row.income += amount
    if (t.type === 'expense') row.expense += amount
    byPeriod.set(periodKey, row)
  }

  const rows = Array.from(byPeriod.values()).sort((a, b) =>
    a.period_key.localeCompare(b.period_key),
  )

  return mapIncomeExpenseTrendRows(rows)
}

function accountTypeById(accounts = []) {
  return new Map(accounts.map((account) => [account.id, account.accountType]))
}

/**
 * Monthly trends series (income, expense, investment flow) from transactions + accounts.
 * @param {Array<Object>} transactions
 * @param {Array<Object>} accounts
 * @param {Object} filters
 */
export function aggregateMonthlyTrendsFromTransactions(
  transactions = [],
  accounts = [],
  filters = {},
) {
  const trendMonths = normalizeTrendMonths(filters.trendMonths)
  const endDateYmd = resolveDateRange(filters).endDate
  const monthBuckets = buildMonthlyTrendMonthBuckets(endDateYmd, trendMonths)
  const accountTypes = accountTypeById(accounts)
  const userId = filters.userId

  const statsByPeriodKey = new Map(
    monthBuckets.map((m) => [
      m.period,
      { income: 0, expense: 0, investmentIn: 0, investmentOut: 0 },
    ]),
  )

  for (const t of transactions) {
    if (userId && t.userId !== userId) continue

    const date = transactionDate(t)
    const period = date.slice(0, 7)
    const stats = statsByPeriodKey.get(period)
    if (!stats) continue

    const amount = Number(t.amount ?? 0) || 0

    if (t.type === 'income') stats.income += amount
    if (t.type === 'expense') stats.expense += amount

    if (
      MONTHLY_TREND_INVESTMENT_IN_TYPES.has(t.type) &&
      t.destinationAccountId
    ) {
      const accountType = accountTypes.get(t.destinationAccountId)
      if (
        accountType &&
        MONTHLY_TREND_INVESTMENT_ACCOUNT_TYPES.has(accountType)
      ) {
        stats.investmentIn += amount
      }
    }

    if (MONTHLY_TREND_INVESTMENT_OUT_TYPES.has(t.type) && t.sourceAccountId) {
      const accountType = accountTypes.get(t.sourceAccountId)
      if (
        accountType &&
        MONTHLY_TREND_INVESTMENT_ACCOUNT_TYPES.has(accountType)
      ) {
        stats.investmentOut += amount
      }
    }
  }

  return buildMonthlyTrendsSeries(monthBuckets, statsByPeriodKey)
}
