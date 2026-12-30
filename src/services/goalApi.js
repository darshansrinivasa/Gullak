import {
  fetchGoalSummaries as webFetchGoalSummaries,
  fetchGoalsDashboardSnapshot as webFetchGoalsDashboardSnapshot,
} from '../platform/web/financeReads.js'
import {
  archiveGoal as webArchiveGoal,
  completeGoal as webCompleteGoal,
  createGoal as webCreateGoal,
  createGoalAllocation as webCreateGoalAllocation,
  deleteGoal as webDeleteGoal,
  deleteGoalAllocation as webDeleteGoalAllocation,
  updateGoal as webUpdateGoal,
  updateGoalAllocation as webUpdateGoalAllocation,
} from '../platform/web/financeWrites.js'

export async function fetchGoalSummaries(userId) {
  return webFetchGoalSummaries(userId)
}

export async function createGoal(payload) {
  return webCreateGoal(payload)
}

export async function updateGoal(goalId, userId, updates) {
  return webUpdateGoal(goalId, userId, updates)
}

export async function deleteGoal(goalId, userId) {
  return webDeleteGoal(goalId, userId)
}

export async function fetchGoalsDashboardSnapshot(userId) {
  return webFetchGoalsDashboardSnapshot(userId)
}

export async function createGoalAllocation(payload) {
  return webCreateGoalAllocation(payload)
}

export async function updateGoalAllocation(allocationId, userId, updates) {
  return webUpdateGoalAllocation(allocationId, userId, updates)
}

export async function deleteGoalAllocation(allocationId, userId) {
  return webDeleteGoalAllocation(allocationId, userId)
}

export async function completeGoal(goalId, userId) {
  return webCompleteGoal(goalId, userId)
}

export async function archiveGoal(goalId, userId) {
  return webArchiveGoal(goalId, userId)
}
