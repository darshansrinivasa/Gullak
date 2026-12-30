import {
  isActiveGoal,
  isArchivedGoal,
  isCompletedGoal,
  isGoalEligibleForCompletion,
} from '@shared/runtime/goalStatus.js'
import { getGoalAllocationHealthSummary } from './allocationHealth'

export const GOAL_SORT_OPTIONS = [
  { value: 'target_date', label: 'Target date (soonest first)' },
  { value: 'progress_desc', label: 'Progress % (high → low)' },
  { value: 'remaining_asc', label: 'Remaining (low → high)' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'target_desc', label: 'Target amount (high → low)' },
]

export const GOAL_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All goals' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'attention', label: 'Needs attention' },
]

export function goalMatchesQuery(goal, query) {
  const q = (query ?? '').trim().toLowerCase()
  if (!q) return true
  return String(goal.name ?? '')
    .toLowerCase()
    .includes(q)
}

export function goalNeedsAttention(goal) {
  if (isArchivedGoal(goal)) return false
  const { hasUnderfunded } = getGoalAllocationHealthSummary(
    goal.allocations ?? [],
  )
  return hasUnderfunded || isGoalEligibleForCompletion(goal)
}

export function sortGoals(goals = [], sortKey = 'target_date') {
  const list = [...goals]
  const noDate = (g) => !g.targetDate

  switch (sortKey) {
    case 'progress_desc':
      return list.sort(
        (a, b) => (b.progressPercent ?? 0) - (a.progressPercent ?? 0),
      )
    case 'remaining_asc':
      return list.sort(
        (a, b) => (a.remainingAmount ?? 0) - (b.remainingAmount ?? 0),
      )
    case 'name':
      return list.sort((a, b) =>
        String(a.name ?? '').localeCompare(String(b.name ?? '')),
      )
    case 'target_desc':
      return list.sort((a, b) => (b.targetAmount ?? 0) - (a.targetAmount ?? 0))
    case 'target_date':
    default:
      return list.sort((a, b) => {
        if (noDate(a) && noDate(b)) return 0
        if (noDate(a)) return 1
        if (noDate(b)) return -1
        return String(a.targetDate).localeCompare(String(b.targetDate))
      })
  }
}

export function filterGoals(
  goals = [],
  { query = '', statusFilter = '' } = {},
) {
  return goals.filter((g) => {
    if (isArchivedGoal(g)) return false
    if (statusFilter === 'active' && !isActiveGoal(g)) return false
    if (statusFilter === 'completed' && !isCompletedGoal(g)) return false
    if (statusFilter === 'attention' && !goalNeedsAttention(g)) return false
    return goalMatchesQuery(g, query)
  })
}

/** Totals for goals still in progress. */
export function computeGoalsSummary(goals = []) {
  const active = goals.filter(isActiveGoal)
  const sum = (key) =>
    active.reduce((total, g) => total + (Number(g[key]) || 0), 0)
  const saved = sum('currentAmount')
  const target = sum('targetAmount')

  return {
    activeCount: active.length,
    completedCount: goals.filter(isCompletedGoal).length,
    saved,
    target,
    // Per goal, so saving extra in one does not hide what another still needs.
    remaining: sum('remainingAmount'),
    percent: target > 0 ? (saved / target) * 100 : 0,
  }
}
