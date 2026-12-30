import { fetchUserPreferences as webFetchUserPreferences } from '../platform/web/financeReads.js'
import { saveUserPreferences as webSaveUserPreferences } from '../platform/web/financeWrites.js'

export async function fetchUserPreferences(userId) {
  return webFetchUserPreferences(userId)
}

export async function saveUserPreferences(userId, partial) {
  return webSaveUserPreferences(userId, partial)
}
