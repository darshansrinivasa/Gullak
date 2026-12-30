/**
 * Stock holding value calculations (totals, not per-share).
 * Supports legacy metadata where currentMarketValue was stored as unit price.
 */

export function roundMoney(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function computeStockInvestedTotal(quantity, averageBuyPrice) {
  const qty = Number(quantity)
  const avg = Number(averageBuyPrice)
  if (!Number.isFinite(qty) || !Number.isFinite(avg) || qty <= 0 || avg <= 0) {
    return null
  }
  return roundMoney(qty * avg)
}

export function computeStockCurrentTotal(quantity, currentMarketPrice) {
  const qty = Number(quantity)
  const price = Number(currentMarketPrice)
  if (
    !Number.isFinite(qty) ||
    !Number.isFinite(price) ||
    qty <= 0 ||
    price <= 0
  ) {
    return null
  }
  return roundMoney(qty * price)
}

/**
 * True when stored value is likely per-share (legacy) rather than position total.
 */
export function isLikelyPerShareMarketPrice(
  stored,
  quantity,
  averageBuyPrice,
  totalInvested,
) {
  const storedNum = Number(stored)
  const qty = Number(quantity)
  const avg = Number(averageBuyPrice)
  const invested = Number(totalInvested)

  if (
    !Number.isFinite(storedNum) ||
    storedNum <= 0 ||
    !Number.isFinite(qty) ||
    qty <= 0
  ) {
    return false
  }

  if (Number.isFinite(avg) && avg > 0) {
    const relToAvg = Math.abs(storedNum - avg) / avg
    if (relToAvg < 0.02) return true
  }

  if (Number.isFinite(invested) && invested > 0) {
    const asTotalFromShares = roundMoney(storedNum * qty)
    const errAsTotal = Math.abs(storedNum - invested)
    const errAsPerShare = Math.abs(asTotalFromShares - invested)
    if (storedNum < invested * 0.35 && errAsPerShare < errAsTotal) {
      return true
    }
  }

  return false
}

/**
 * Resolve per-share market price from metadata (new field or legacy currentMarketValue).
 */
export function resolveStockMarketPricePerShare(meta = {}) {
  if (meta.currentMarketPrice != null && meta.currentMarketPrice !== '') {
    const price = Number(meta.currentMarketPrice)
    if (Number.isFinite(price) && price > 0) return price
  }

  const legacy = meta.currentMarketValue
  if (legacy == null || legacy === '') return null

  const legacyNum = Number(legacy)
  if (!Number.isFinite(legacyNum) || legacyNum <= 0) return null

  if (
    isLikelyPerShareMarketPrice(
      legacyNum,
      meta.quantity,
      meta.averageBuyPrice,
      meta.totalInvested,
    )
  ) {
    return legacyNum
  }

  const qty = Number(meta.quantity)
  if (Number.isFinite(qty) && qty > 0) {
    return roundMoney(legacyNum / qty)
  }

  return legacyNum
}

export function resolveStockInvestedAmount(meta = {}, accountBalance = 0) {
  const stored = meta.totalInvested
  if (stored != null && stored !== '') {
    const n = Number(stored)
    if (Number.isFinite(n) && n > 0) return roundMoney(n)
  }

  const computed = computeStockInvestedTotal(
    meta.quantity,
    meta.averageBuyPrice,
  )
  if (computed != null) return computed

  const balance = Number(accountBalance)
  if (Number.isFinite(balance) && balance > 0) {
    if (
      isLikelyPerShareMarketPrice(
        balance,
        meta.quantity,
        meta.averageBuyPrice,
        null,
      )
    ) {
      return (
        computeStockInvestedTotal(meta.quantity, meta.averageBuyPrice) ??
        balance
      )
    }
    return roundMoney(balance)
  }

  return 0
}

export function resolveStockCurrentValue(meta = {}, accountBalance = 0) {
  const qty = Number(meta.quantity)
  const price = resolveStockMarketPricePerShare(meta)

  if (Number.isFinite(qty) && qty > 0 && price != null) {
    const total = computeStockCurrentTotal(qty, price)
    if (total != null) return total
  }

  const legacyTotal = meta.currentMarketValue
  if (legacyTotal != null && legacyTotal !== '') {
    const legacyNum = Number(legacyTotal)
    if (Number.isFinite(legacyNum) && legacyNum > 0) {
      if (
        isLikelyPerShareMarketPrice(
          legacyNum,
          meta.quantity,
          meta.averageBuyPrice,
          meta.totalInvested,
        )
      ) {
        return computeStockCurrentTotal(qty, legacyNum) ?? roundMoney(legacyNum)
      }
      return roundMoney(legacyNum)
    }
  }

  const balance = Number(accountBalance)
  if (Number.isFinite(balance) && balance > 0) {
    if (
      isLikelyPerShareMarketPrice(
        balance,
        meta.quantity,
        meta.averageBuyPrice,
        meta.totalInvested,
      )
    ) {
      return computeStockCurrentTotal(qty, balance) ?? roundMoney(balance)
    }
    return roundMoney(balance)
  }

  return resolveStockInvestedAmount(meta, accountBalance)
}

export function computeStockGainLoss(investedAmount, currentValue) {
  const invested = Number(investedAmount) || 0
  const current = Number(currentValue) || 0
  const gainLoss = roundMoney(current - invested)
  const gainLossPercent =
    invested > 0 ? roundMoney((gainLoss / invested) * 100) : 0
  return { gainLoss, gainLossPercent }
}

/**
 * Build stock metadata + account balance for create/update.
 */
export const HOLDING_STATUS = {
  ACTIVE: 'active',
  NO_LONGER_HELD: 'no_longer_held',
}

/**
 * Build stock metadata + account balance from a parsed broker holding.
 */
export function buildStockPayloadFromHolding(holding, { broker, syncSource }) {
  const quantity = Number(holding.quantity)
  const averageBuyPrice = Number(holding.averageBuyPrice)
  const totalInvested = roundMoney(Number(holding.totalInvested))
  const currentMarketPrice =
    holding.currentMarketPrice != null
      ? Number(holding.currentMarketPrice)
      : null

  const currentMarketValue =
    holding.currentMarketValue != null
      ? roundMoney(Number(holding.currentMarketValue))
      : currentMarketPrice != null && !Number.isNaN(currentMarketPrice)
        ? computeStockCurrentTotal(quantity, currentMarketPrice)
        : null

  const currentBalance =
    currentMarketValue != null ? currentMarketValue : totalInvested

  const instrumentName = holding.instrumentName.trim()
  const stockSymbol = holding.stockSymbol?.trim() || instrumentName

  return {
    accountName: instrumentName,
    providerName: broker,
    accountType: 'stocks',
    currentBalance,
    includeInTotal: true,
    investmentDetails: {
      detailType: 'stocks',
      metadata: {
        stockName: instrumentName,
        stockSymbol,
        quantity,
        averageBuyPrice,
        totalInvested,
        investmentDate: null,
        currentMarketPrice:
          currentMarketPrice != null && !Number.isNaN(currentMarketPrice)
            ? currentMarketPrice
            : null,
        currentMarketValue,
        holdingStatus: HOLDING_STATUS.ACTIVE,
        lastSyncedAt: new Date().toISOString(),
        syncSource,
      },
    },
  }
}

export function buildStockPayloadFromForm(form) {
  const quantity = Number(form.quantity)
  const averageBuyPrice = Number(form.averageBuyPrice)
  const totalInvested = roundMoney(Number(form.totalInvested))
  const currentMarketPrice = form.currentMarketPrice
    ? Number(form.currentMarketPrice)
    : null

  const currentMarketValue =
    currentMarketPrice != null && !Number.isNaN(currentMarketPrice)
      ? computeStockCurrentTotal(quantity, currentMarketPrice)
      : null

  const currentBalance =
    currentMarketValue != null ? currentMarketValue : totalInvested

  return {
    currentBalance,
    investmentDetails: {
      detailType: 'stocks',
      metadata: {
        stockName: form.stockName.trim(),
        stockSymbol: form.stockSymbol?.trim() || null,
        quantity,
        averageBuyPrice,
        totalInvested,
        investmentDate: form.investmentDate || null,
        currentMarketPrice:
          currentMarketPrice != null && !Number.isNaN(currentMarketPrice)
            ? currentMarketPrice
            : null,
        currentMarketValue,
      },
    },
  }
}
