import dayjs from 'dayjs'
import { INVESTMENT_STATUS } from '../data/investmentStatus.js'
import { computeRdTotals } from './rdCalculations.js'

function getMaturityDateRaw(account) {
  const meta = account.investmentDetails?.metadata ?? {}
  return account.accountType === 'fd'
    ? meta.fdMaturityDate
    : meta.rdMaturityDate
}

function resolveDisplayAmount(account) {
  const meta = account.investmentDetails?.metadata ?? {}

  if (account.accountType === 'fd') {
    return (
      meta.maturityAmount ??
      meta.expectedMaturityAmount ??
      meta.principalAmount ??
      account.currentBalance
    )
  }

  const rdTotals = computeRdTotals({
    rdStartDate: meta.rdStartDate,
    rdMaturityDate: meta.rdMaturityDate,
    monthlyContribution: meta.monthlyContribution,
  })

  return (
    meta.finalValue ??
    meta.expectedMaturityAmount ??
    rdTotals.currentInvestedAmount ??
    account.currentBalance
  )
}

function buildMaturityRow(account, now = dayjs()) {
  const meta = account.investmentDetails?.metadata ?? {}
  const maturityDateRaw = getMaturityDateRaw(account)
  const maturity = maturityDateRaw ? dayjs(maturityDateRaw) : null
  const today = now.startOf('day')
  const maturityDay = maturity?.isValid() ? maturity.startOf('day') : null
  const daysRemaining = maturityDay ? maturityDay.diff(today, 'day') : null
  const status = account.investmentStatus ?? INVESTMENT_STATUS.ACTIVE

  return {
    id: account.id,
    investmentName: account.accountName,
    type: account.accountType,
    maturityDate: maturityDay?.format('YYYY-MM-DD') ?? null,
    daysRemaining,
    amount: Number(resolveDisplayAmount(account)) || 0,
    status,
    completionDate: meta.completionDate ?? meta.maturityRecordedAt ?? null,
    settledAt:
      status === INVESTMENT_STATUS.CLOSED
        ? (meta.settlementDate ?? null)
        : null,
  }
}

/**
 * Build a flat list of FD/RD holdings with maturity metadata (active upcoming only).
 */
export function getFdRdMaturities(investmentAccounts, now = dayjs()) {
  const { upcoming } = classifyFdRdMaturities(investmentAccounts, now)
  return upcoming
}

/**
 * Classify FD/RD investments into maturity lifecycle buckets.
 */
export function classifyFdRdMaturities(investmentAccounts, now = dayjs()) {
  const upcoming = []
  const eligible = []
  const matured = []
  const closed = []

  for (const account of investmentAccounts ?? []) {
    if (account.accountType !== 'fd' && account.accountType !== 'rd') continue

    const row = buildMaturityRow(account, now)
    const status = row.status

    if (status === INVESTMENT_STATUS.CLOSED) {
      closed.push(row)
      continue
    }

    if (status === INVESTMENT_STATUS.MATURED) {
      matured.push(row)
      continue
    }

    if (row.daysRemaining == null) continue

    if (row.daysRemaining <= 0) {
      eligible.push(row)
    } else {
      upcoming.push(row)
    }
  }

  const sortByDays = (a, b) => {
    const da = a.daysRemaining ?? 999999
    const db = b.daysRemaining ?? 999999
    return da - db || a.investmentName.localeCompare(b.investmentName)
  }

  upcoming.sort(sortByDays)
  eligible.sort(sortByDays)
  matured.sort(
    (a, b) =>
      (b.maturityDate ?? '').localeCompare(a.maturityDate ?? '') ||
      a.investmentName.localeCompare(b.investmentName),
  )
  closed.sort(
    (a, b) =>
      (b.maturityDate ?? '').localeCompare(a.maturityDate ?? '') ||
      a.investmentName.localeCompare(b.investmentName),
  )

  return { upcoming, eligible, matured, closed }
}

export function isFdRdEligibleForMaturity(account, now = dayjs()) {
  if (account.accountType !== 'fd' && account.accountType !== 'rd') return false
  const status = account.investmentStatus ?? INVESTMENT_STATUS.ACTIVE
  if (status !== INVESTMENT_STATUS.ACTIVE) return false

  const maturityDateRaw = getMaturityDateRaw(account)
  if (!maturityDateRaw) return false

  const maturityDay = dayjs(maturityDateRaw).startOf('day')
  if (!maturityDay.isValid()) return false

  return maturityDay.diff(now.startOf('day'), 'day') <= 0
}

export function splitMaturitiesByHorizon(maturities) {
  const next30 = []
  const next90 = []
  const later = []

  for (const row of maturities ?? []) {
    if (row.daysRemaining <= 30) {
      next30.push(row)
    } else if (row.daysRemaining <= 90) {
      next90.push(row)
    } else {
      later.push(row)
    }
  }

  return { next30, next90, later }
}

export function sumMaturityAmount(list) {
  return (list ?? []).reduce((acc, row) => acc + (Number(row.amount) || 0), 0)
}

/** Settlement / display amount for a matured FD or RD holding. */
export function resolveSettlementAmount(account) {
  return resolveDisplayAmount(account)
}
