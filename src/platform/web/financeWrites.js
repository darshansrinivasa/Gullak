import dayjs from 'dayjs'
import { supabase } from '../../lib/supabaseClient'
import { getInvestmentAccountValue } from '../../utils/investmentAccountValue.js'
import {
  fetchGoalSummaries,
  reloadFinanceSnapshot,
  resolveSessionProfile,
} from './financeReads.js'

async function callWrite(name, payload = {}) {
  const profile = await resolveSessionProfile()
  if (payload.userId && payload.userId !== profile.id) {
    throw new Error('This profile is not available in this session.')
  }

  const { data, error } = await supabase.rpc(name, {
    payload: { ...payload, userId: profile.id },
  })
  if (error) {
    throw new Error(error.message)
  }

  let snap = await reloadFinanceSnapshot()
  const today = dayjs().format('YYYY-MM-DD')
  if (!snap.netWorth.some((row) => row.snapshotDate === today)) {
    const netWorth = snap.accounts
      .filter((account) => account.includeInTotal)
      .reduce((sum, account) => sum + getInvestmentAccountValue(account), 0)
    const inserted = await supabase.from('net_worth_history').insert({
      user_id: profile.id,
      snapshot_date: today,
      net_worth: netWorth,
    })
    if (inserted.error && inserted.error.code !== '23505') {
      throw new Error(
        `The change was saved, but today's net worth snapshot could not be recorded: ${inserted.error.message}`,
      )
    }
    if (!inserted.error) snap = await reloadFinanceSnapshot()
  }

  return { data, snap }
}

export async function createAccount(payload) {
  const { data, snap } = await callWrite('create_finance_account', payload)
  return snap.accounts.find((account) => account.id === data.id) ?? null
}

export async function updateAccount(accountId, updates) {
  const { data, snap } = await callWrite('update_finance_account', { ...updates, id: accountId })
  return snap.accounts.find((account) => account.id === data.id) ?? null
}

export async function updateOpeningBalance(accountId, openingBalance) {
  const { data, snap } = await callWrite('update_opening_balance', {
    id: accountId,
    openingBalance,
  })
  return snap.accounts.find((account) => account.id === data.id) ?? null
}

export async function deleteAccount(accountId) {
  const { data } = await callWrite('delete_finance_account', { id: accountId })
  return Boolean(data)
}

export async function createTransaction(payload) {
  const { data, snap } = await callWrite('create_finance_transaction', payload)
  return snap.transactions.find((transaction) => transaction.id === data.id) ?? null
}

export async function updateTransaction(id, updates) {
  const { data, snap } = await callWrite('update_finance_transaction', { ...updates, id })
  return snap.transactions.find((transaction) => transaction.id === data.id) ?? null
}

export async function deleteTransaction(id) {
  const { data } = await callWrite('delete_finance_transaction', { id })
  return Boolean(data)
}

export async function createInvestmentTransaction(payload) {
  const { data, snap } = await callWrite('create_investment_transaction', payload)
  return {
    transaction: snap.transactions.find((transaction) => transaction.id === data.transactionId) ?? null,
    investmentAccountId: data.investmentAccountId,
  }
}

export async function markInvestmentMatured(accountId, userId) {
  const { data, snap } = await callWrite('mark_investment_matured', { accountId, userId })
  return snap.accounts.find((account) => account.id === data.id) ?? null
}

export async function settleMaturedInvestment(accountId, userId, destinationAccountId) {
  return callWrite('settle_matured_investment', {
    accountId,
    userId,
    destinationAccountId,
  })
}

export async function createAccountReconciliation(payload) {
  const { data, snap } = await callWrite('reconcile_finance_account', payload)
  return {
    reconciliation: snap.reconciliations.find((row) => row.id === data.reconciliationId) ?? null,
    account: snap.accounts.find((account) => account.id === data.accountId) ?? null,
  }
}

export async function upsertBudget(payload) {
  const { data, snap } = await callWrite('upsert_finance_budget', payload)
  return snap.budgets.find((budget) => budget.id === data.id) ?? null
}

export async function deleteBudget(budgetId, userId) {
  const { data } = await callWrite('delete_finance_budget', { id: budgetId, userId })
  return Boolean(data)
}

export async function copyBudgets(payload) {
  const { data } = await callWrite('copy_finance_budgets', payload)
  return data
}

export async function saveUserPreferences(userId, partial) {
  const { snap } = await callWrite('save_finance_preferences', {
    userId,
    preferences: partial,
  })
  return snap.preferences
}

export async function writeCategory(payload) {
  const { data, snap } = await callWrite('write_finance_category', payload)
  if (payload.action.includes('group')) {
    return snap.groups.find((group) => group.id === data.id) ?? null
  }
  return snap.categories.find((category) => category.id === data.id) ?? null
}

async function goalFromSnapshot(data, snap) {
  const summaries = await fetchGoalSummaries(snap.profileId)
  return summaries.find((goal) => goal.id === data.id) ?? null
}

export async function createGoal(payload) {
  const { data, snap } = await callWrite('write_finance_goal', { ...payload, action: 'create' })
  return goalFromSnapshot(data, snap)
}

export async function updateGoal(goalId, userId, updates) {
  const { data, snap } = await callWrite('write_finance_goal', {
    ...updates,
    action: 'update',
    id: goalId,
    userId,
  })
  return goalFromSnapshot(data, snap)
}

export async function deleteGoal(goalId, userId) {
  await callWrite('write_finance_goal', { action: 'delete', id: goalId, userId })
  return true
}

export async function completeGoal(goalId, userId) {
  const { data, snap } = await callWrite('write_finance_goal', {
    action: 'complete',
    id: goalId,
    userId,
  })
  return goalFromSnapshot(data, snap)
}

export async function archiveGoal(goalId, userId) {
  const { data, snap } = await callWrite('write_finance_goal', {
    action: 'archive',
    id: goalId,
    userId,
  })
  return goalFromSnapshot(data, snap)
}

export async function createGoalAllocation(payload) {
  const { data } = await callWrite('write_finance_allocation', { ...payload, action: 'create' })
  return data
}

export async function updateGoalAllocation(allocationId, userId, updates) {
  const { data } = await callWrite('write_finance_allocation', {
    ...updates,
    action: 'update',
    id: allocationId,
    userId,
  })
  return data
}

export async function deleteGoalAllocation(allocationId, userId) {
  const { data } = await callWrite('write_finance_allocation', {
    action: 'delete',
    id: allocationId,
    userId,
  })
  return Boolean(data?.deleted)
}

export async function createObligation(payload) {
  const { data, snap } = await callWrite('write_finance_obligation', { ...payload, action: 'create' })
  return snap.obligations.find((row) => row.id === data.id) ?? null
}

export async function updateObligation(obligationId, userId, updates) {
  const { data, snap } = await callWrite('write_finance_obligation', {
    ...updates,
    action: 'update',
    id: obligationId,
    userId,
  })
  return snap.obligations.find((row) => row.id === data.id) ?? null
}

export async function deleteObligation(obligationId, userId) {
  const { data } = await callWrite('write_finance_obligation', {
    action: 'delete',
    id: obligationId,
    userId,
  })
  return Boolean(data?.deleted)
}
