import {
  fetchLatestReconciliation as webFetchLatestReconciliation,
  fetchReconciliationCount as webFetchReconciliationCount,
  fetchReconciliationsByAccountId as webFetchReconciliationsByAccountId,
} from '../platform/web/financeReads.js'
import { createAccountReconciliation as webCreateAccountReconciliation } from '../platform/web/financeWrites.js'

export async function createAccountReconciliation(payload) {
  return webCreateAccountReconciliation(payload)
}

export async function fetchReconciliationsByAccountId(accountId, options = {}) {
  return webFetchReconciliationsByAccountId(accountId, options)
}

export async function fetchLatestReconciliation(accountId, options = {}) {
  return webFetchLatestReconciliation(accountId, options)
}

export async function fetchReconciliationCount(accountId, options = {}) {
  return webFetchReconciliationCount(accountId, options)
}
