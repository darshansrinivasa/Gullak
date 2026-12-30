import { isInvestmentAccountType } from '../../../shared/runtime/accountClassification.js'

function asNumber(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function asDate(value) {
  if (!value) return value ?? null
  const text = String(value)
  return text.length >= 10 ? text.slice(0, 10) : text
}

function parseMetadata(raw) {
  if (!raw || raw === '{}') return {}
  if (typeof raw === 'object') return raw
  try {
    const parsed = JSON.parse(raw)
    return typeof parsed === 'object' && parsed !== null ? parsed : {}
  } catch {
    return {}
  }
}

export function mapCloudAccount(row, goalName = null) {
  if (!row) return null
  const balance = asNumber(row.current_balance)
  return {
    id: row.id,
    userId: row.user_id,
    accountName: row.account_name,
    providerName: row.provider_name ?? '',
    accountType: row.account_type,
    isInvestmentAccount: isInvestmentAccountType(row.account_type),
    currentBalance: balance,
    openingBalance: row.opening_balance != null ? asNumber(row.opening_balance) : balance,
    creditLimit: row.credit_limit != null ? asNumber(row.credit_limit) : null,
    includeInTotal: row.include_in_total == null ? true : Boolean(row.include_in_total),
    notes: row.notes ?? '',
    goalId: row.goal_id ?? null,
    goalName,
    categoryId: row.category_id ?? null,
    investmentStatus: row.investment_status ?? 'active',
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  }
}

export function mapCloudInvestmentDetails(row) {
  if (!row) return null
  return {
    accountId: row.account_id,
    detailType: row.detail_type,
    linkedBankAccountId: row.linked_bank_account_id ?? null,
    metadata: parseMetadata(row.metadata),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapCloudTransaction(row, categoryName, investmentName) {
  if (!row) return null
  const sourceAccountId = row.source_account_id ?? null
  const destinationAccountId = row.destination_account_id ?? null
  let accountId = null
  if (row.type === 'income') accountId = destinationAccountId
  else if (row.type === 'expense') accountId = sourceAccountId

  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    sourceAccountId,
    destinationAccountId,
    accountId,
    categoryId: row.category_id ?? null,
    category: categoryName ?? row.category,
    amount: asNumber(row.amount),
    note: row.note,
    date: asDate(row.transaction_date),
    created_at: row.created_at,
    investmentId: row.investment_id ?? null,
    investmentName: investmentName ?? null,
  }
}

export function mapCloudCategory(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type,
    icon: row.icon ?? '',
    color: row.color ?? '',
    groupName: row.group_name ?? '',
    groupId: row.group_id ?? null,
    isSystem: Boolean(row.is_system),
    isActive: row.is_active == null ? true : Boolean(row.is_active),
    createdAt: row.created_at,
  }
}

export function mapCloudGroup(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    name: row.name,
    isSystem: Boolean(row.is_system),
    isActive: row.is_active == null ? true : Boolean(row.is_active),
    createdAt: row.created_at,
  }
}

export function mapCloudBudget(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    monthlyLimit: asNumber(row.monthly_limit),
    warningThreshold: row.warning_threshold != null ? asNumber(row.warning_threshold) : 80,
    thresholdEnabled: row.threshold_enabled == null ? true : Boolean(row.threshold_enabled),
    month: Number(row.month),
    year: Number(row.year),
    createdAt: row.created_at,
  }
}

export function mapCloudReconciliation(row) {
  if (!row) return null
  return {
    id: row.id,
    accountId: row.account_id,
    oldBalance: asNumber(row.old_balance),
    actualBalance: asNumber(row.actual_balance),
    difference: asNumber(row.difference),
    reason: row.reason ?? '',
    createdAt: row.created_at,
  }
}

export function mapCloudNetWorth(row) {
  return {
    snapshotDate: asDate(row.snapshot_date),
    netWorth: asNumber(row.net_worth),
  }
}

export function mapCloudGoal(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    targetAmount: asNumber(row.target_amount),
    targetDate: row.target_date ?? null,
    notes: row.notes ?? '',
    status: row.status ?? 'active',
    completionDate: row.completion_date ?? null,
    finalProgressAmount:
      row.final_progress_amount != null ? asNumber(row.final_progress_amount) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapCloudObligation(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    amount: asNumber(row.amount),
    dueDate: asDate(row.due_date),
    frequency: row.frequency,
    notes: row.notes ?? '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
