import { getBrokerSyncConfig } from '../data/brokerSync/index.js'
import {
  buildStockPayloadFromHolding,
  HOLDING_STATUS,
  roundMoney,
} from './stockCalculations.js'

function normalizeKey(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
}

export function buildStockMatchKey(broker, instrumentName) {
  return `${normalizeKey(broker)}::${normalizeKey(instrumentName)}`
}

function resolveInstrumentKeys(account) {
  const meta = account.investmentDetails?.metadata ?? {}
  const keys = new Set()
  const name = meta.stockName ?? account.accountName
  const symbol = meta.stockSymbol

  if (name) keys.add(normalizeKey(name))
  if (symbol) keys.add(normalizeKey(symbol))
  return keys
}

export function findMatchingStockAccount(
  existingAccounts,
  broker,
  instrumentName,
) {
  const targetKey = normalizeKey(instrumentName)
  const brokerKey = normalizeKey(broker)

  return (
    existingAccounts.find((account) => {
      if (account.accountType !== 'stocks') return false
      if (normalizeKey(account.providerName) !== brokerKey) return false
      return resolveInstrumentKeys(account).has(targetKey)
    }) ?? null
  )
}

function payloadsAreEqual(existingAccount, nextPayload) {
  const existingMeta = existingAccount.investmentDetails?.metadata ?? {}
  const nextMeta = nextPayload.investmentDetails.metadata

  const fields = [
    ['quantity', nextMeta.quantity],
    ['averageBuyPrice', nextMeta.averageBuyPrice],
    ['totalInvested', nextMeta.totalInvested],
    ['currentMarketPrice', nextMeta.currentMarketPrice ?? null],
    ['currentMarketValue', nextMeta.currentMarketValue ?? null],
  ]

  return fields.every(([key, nextValue]) => {
    const existingValue = existingMeta[key] ?? null
    if (existingValue == null && nextValue == null) return true
    return roundMoney(existingValue) === roundMoney(nextValue)
  })
}

function buildSoldPayload(account, { syncSource }) {
  const existingMeta = account.investmentDetails?.metadata ?? {}

  return {
    includeInTotal: false,
    currentBalance: 0,
    investmentDetails: {
      detailType: 'stocks',
      metadata: {
        ...existingMeta,
        quantity: 0,
        totalInvested: 0,
        currentMarketPrice: null,
        currentMarketValue: 0,
        holdingStatus: HOLDING_STATUS.NO_LONGER_HELD,
        lastSyncedAt: new Date().toISOString(),
        syncSource,
        soldAt: new Date().toISOString(),
      },
    },
  }
}

/**
 * Synchronize stock holdings from a parsed broker CSV.
 * Creates new positions, updates existing ones, and marks missing ones as no longer held.
 */
export async function syncStockPortfolio({
  brokerId,
  holdings,
  existingAccounts,
  createAccount,
  updateAccount,
}) {
  const brokerConfig = getBrokerSyncConfig(brokerId)
  if (!brokerConfig) {
    throw new Error('Portfolio sync is not available for this broker.')
  }

  const broker = brokerConfig.providerName
  const syncSource = brokerConfig.syncSource
  const stats = {
    created: 0,
    updated: 0,
    skipped: 0,
    markedSold: 0,
  }

  const syncedKeys = new Set()
  const stockAccounts = existingAccounts.filter(
    (a) => a.accountType === 'stocks',
  )

  for (const holding of holdings) {
    const matchKey = buildStockMatchKey(broker, holding.instrumentName)
    if (syncedKeys.has(matchKey)) {
      stats.skipped += 1
      continue
    }
    syncedKeys.add(matchKey)

    const payload = buildStockPayloadFromHolding(holding, {
      broker,
      syncSource,
    })
    const existing = findMatchingStockAccount(
      stockAccounts,
      broker,
      holding.instrumentName,
    )

    if (existing) {
      if (payloadsAreEqual(existing, payload)) {
        stats.skipped += 1
        continue
      }

      await updateAccount(existing.id, {
        accountName: payload.accountName,
        currentBalance: payload.currentBalance,
        includeInTotal: true,
        investmentDetails: {
          detailType: 'stocks',
          metadata: {
            ...(existing.investmentDetails?.metadata ?? {}),
            ...payload.investmentDetails.metadata,
            holdingStatus: HOLDING_STATUS.ACTIVE,
          },
        },
      })
      stats.updated += 1
      continue
    }

    await createAccount(payload)
    stats.created += 1
  }

  const brokerStocks = stockAccounts.filter(
    (account) =>
      normalizeKey(account.providerName) === normalizeKey(broker) &&
      account.investmentDetails?.metadata?.holdingStatus !==
        HOLDING_STATUS.NO_LONGER_HELD,
  )

  for (const account of brokerStocks) {
    const keys = [...resolveInstrumentKeys(account)].map((key) =>
      buildStockMatchKey(broker, key),
    )
    const stillHeld = keys.some((key) => syncedKeys.has(key))
    if (stillHeld) continue

    await updateAccount(account.id, buildSoldPayload(account, { syncSource }))
    stats.markedSold += 1
  }

  return stats
}
