export const ALLOCATION_HEALTH_STATUS = {
  HEALTHY: 'healthy',
  UNDERFUNDED: 'underfunded',
}

/**
 * Compare allocated amount against the account's current balance.
 * Informational only — does not modify allocations or goal progress.
 */
export function getAllocationHealth(allocation) {
  const allocated = Number(allocation.allocatedAmount) || 0
  const balance = Number(allocation.accountBalance) || 0

  if (balance >= allocated) {
    return {
      status: ALLOCATION_HEALTH_STATUS.HEALTHY,
      shortfall: 0,
      isUnderfunded: false,
    }
  }

  return {
    status: ALLOCATION_HEALTH_STATUS.UNDERFUNDED,
    shortfall: allocated - balance,
    isUnderfunded: true,
  }
}

export function enrichAllocationWithHealth(allocation) {
  const health = getAllocationHealth(allocation)
  return { ...allocation, health }
}

export function getGoalAllocationHealthSummary(allocations = []) {
  const enriched = allocations.map(enrichAllocationWithHealth)
  const underfunded = enriched.filter((a) => a.health.isUnderfunded)

  return {
    allocations: enriched,
    hasUnderfunded: underfunded.length > 0,
    underfundedCount: underfunded.length,
  }
}

/**
 * Overlay live account balances onto goal allocations for real-time health checks.
 */
export function enrichAllocationsWithLiveBalances(
  allocations = [],
  accounts = [],
) {
  if (!allocations.length) return allocations

  const balanceByAccountId = new Map(
    accounts.map((a) => [a.id, Number(a.currentBalance) || 0]),
  )

  return allocations.map((alloc) => ({
    ...alloc,
    accountBalance:
      balanceByAccountId.get(alloc.accountId) ?? alloc.accountBalance ?? 0,
  }))
}
