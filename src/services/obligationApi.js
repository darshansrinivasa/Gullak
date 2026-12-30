import { fetchObligations } from '../platform/web/financeReads.js'
import {
  createObligation as webCreateObligation,
  deleteObligation as webDeleteObligation,
  updateObligation as webUpdateObligation,
} from '../platform/web/financeWrites.js'

export async function fetchObligationsByUserId(userId, options = {}) {
  return fetchObligations(userId, options)
}

export async function createObligation(payload) {
  return webCreateObligation(payload)
}

export async function updateObligation(obligationId, userId, updates) {
  return webUpdateObligation(obligationId, userId, updates)
}

export async function deleteObligation(obligationId, userId) {
  return webDeleteObligation(obligationId, userId)
}
