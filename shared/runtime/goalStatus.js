/**
 * Goal lifecycle status constants and helpers.
 * Shared by report utils and UI.
 */

export const GOAL_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  ARCHIVED: 'archived',
}

export const GOAL_STATUS_LABELS = {
  active: 'Active',
  completed: 'Completed',
  archived: 'Archived',
}

export function isActiveGoal(goal) {
  return (goal?.status ?? GOAL_STATUS.ACTIVE) === GOAL_STATUS.ACTIVE
}

export function isCompletedGoal(goal) {
  return goal?.status === GOAL_STATUS.COMPLETED
}

export function isArchivedGoal(goal) {
  return goal?.status === GOAL_STATUS.ARCHIVED
}

export function isGoalEligibleForCompletion(summary) {
  if (!isActiveGoal(summary)) return false
  const target = Number(summary?.targetAmount) || 0
  const current = Number(summary?.currentAmount) || 0
  return target > 0 && current >= target
}

export function filterActiveGoals(summaries) {
  return (summaries ?? []).filter(isActiveGoal)
}

export function filterVisibleGoals(summaries) {
  return (summaries ?? []).filter((g) => !isArchivedGoal(g))
}
