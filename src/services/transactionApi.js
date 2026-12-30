import { fetchTransactions } from '../platform/web/financeReads.js'
import {
  createInvestmentTransaction as webCreateInvestmentTransaction,
  createTransaction as webCreateTransaction,
  deleteTransaction as webDeleteTransaction,
  updateTransaction as webUpdateTransaction,
} from '../platform/web/financeWrites.js'

export async function fetchTransactionsByUserId(userId) {
  return fetchTransactions(userId)
}

export async function createTransaction(payload) {
  return webCreateTransaction(payload)
}

export async function updateTransaction(id, updates) {
  return webUpdateTransaction(id, updates)
}

export async function deleteTransaction(id) {
  return webDeleteTransaction(id)
}

export async function createInvestmentTransaction(payload) {
  return webCreateInvestmentTransaction(payload)
}
