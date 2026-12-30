import { fetchNetWorthHistory as webFetchNetWorthHistory } from '../platform/web/financeReads.js'

/**
 * Fetch net worth history snapshots for a user.
 * @param {string} userId
 * @param {{ startDate?: string, endDate?: string, limit?: number }} [options]
 */
export async function fetchNetWorthHistory(userId, options = {}) {
  return webFetchNetWorthHistory(userId, options)
}
