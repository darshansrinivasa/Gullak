import { INVESTMENT_ACCOUNT_TYPES } from '../../../shared/runtime/accountClassification.js'
import { GOAL_STATUS } from '../../../shared/runtime/goalStatus.js'

const investmentTypeSet = new Set(INVESTMENT_ACCOUNT_TYPES)

/**
 * Sum current balances for investment accounts not linked to a goal.
 * Goal totals for reports.
 * @param {Array<{ goalId?: string | null, accountType?: string, currentBalance?: number }>} accounts
 */
export function computeUnlinkedInvestmentTotal(accounts = []) {
  let total = 0
  for (const account of accounts) {
    if (account.goalId) continue
    if (!investmentTypeSet.has(account.accountType)) continue
    total += Number(account.currentBalance ?? 0) || 0
  }
  return total
}

/**
 * Goal analytics bundle for Reports and dashboard widgets.
 * @param {Array<Object>} allSummaries - Goal summaries with progress fields
 * @param {number} unlinkedInvestmentTotal - Sum of unassigned investment balances
 */
export function buildGoalReportAnalytics(
  allSummaries = [],
  unlinkedInvestmentTotal = 0,
) {
  const summaries = allSummaries.filter((g) => g.status === GOAL_STATUS.ACTIVE)
  const completedGoals = allSummaries.filter(
    (g) => g.status === GOAL_STATUS.COMPLETED,
  )
  const archivedGoals = allSummaries.filter(
    (g) => g.status === GOAL_STATUS.ARCHIVED,
  )

  const linkedTotal = summaries.reduce((s, g) => s + g.currentAmount, 0)
  const donutTotal = linkedTotal + unlinkedInvestmentTotal

  const allocationByGoal = summaries.map((g) => ({
    goalId: g.id,
    name: g.name,
    amount: g.currentAmount,
    percent: donutTotal > 0 ? (g.currentAmount / donutTotal) * 100 : 0,
    progressPercent: g.progressPercent,
    targetAmount: g.targetAmount,
    remainingAmount: g.remainingAmount,
    linkedCount: g.linkedCount,
  }))

  if (unlinkedInvestmentTotal > 0) {
    allocationByGoal.push({
      goalId: null,
      name: 'Unassigned',
      amount: unlinkedInvestmentTotal,
      percent:
        donutTotal > 0 ? (unlinkedInvestmentTotal / donutTotal) * 100 : 0,
      progressPercent: null,
      targetAmount: null,
      remainingAmount: null,
      linkedCount: null,
    })
  }

  const sortedByCompletion = [...summaries].sort(
    (a, b) => b.progressPercent - a.progressPercent,
  )
  const closestToCompletion =
    sortedByCompletion.find(
      (g) => g.targetAmount > 0 && g.progressPercent < 100,
    ) ?? null
  const needsFunding =
    [...summaries]
      .filter((g) => g.targetAmount > 0 && g.progressPercent < 100)
      .sort((a, b) => a.progressPercent - b.progressPercent)[0] ?? null

  return {
    summaries,
    allSummaries,
    completedGoals,
    archivedGoals,
    unlinkedInvestmentTotal,
    allocationByGoal,
    donutTotal,
    closestToCompletion,
    needsFunding,
    topByProgress: sortedByCompletion.slice(0, 5),
  }
}
