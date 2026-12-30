import {
  parseZerodhaHoldingsCsv,
  validateZerodhaHoldingsCsv,
} from './zerodhaParser.js'

/** Brokers that support portfolio sync via CSV upload. */
export const PORTFOLIO_SYNC_BROKERS = [
  { id: 'zerodha', label: 'Zerodha', providerName: 'Zerodha' },
]

const BROKER_REGISTRY = {
  zerodha: {
    id: 'zerodha',
    label: 'Zerodha',
    providerName: 'Zerodha',
    syncSource: 'zerodha-csv',
    validate: validateZerodhaHoldingsCsv,
    parse: parseZerodhaHoldingsCsv,
  },
}

export function supportsPortfolioSync(accountType) {
  return accountType === 'stocks'
}

export function getPortfolioSyncBrokers() {
  return PORTFOLIO_SYNC_BROKERS
}

export function getBrokerSyncConfig(brokerId) {
  return BROKER_REGISTRY[brokerId] ?? null
}

export function parseBrokerHoldingsCsv(brokerId, text) {
  const config = getBrokerSyncConfig(brokerId)
  if (!config) {
    throw new Error('Portfolio sync is not available for this broker yet.')
  }
  return config.parse(text)
}
