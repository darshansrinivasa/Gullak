import { parseCsvText, parseNumericValue, pickField } from './csvUtils.js'

const SYMBOL_ALIASES = [
  'symbol',
  'tradingsymbol',
  'trading symbol',
  'instrument',
]

const QUANTITY_ALIASES = ['quantity', 'qty', 'qty ']

const AVG_PRICE_ALIASES = [
  'average price',
  'avg price',
  'avg cost',
  'average buy price',
  'average cost',
]

const LAST_PRICE_ALIASES = [
  'close price',
  'last price',
  'ltp',
  'current price',
  'previous close',
]

const INVESTED_ALIASES = ['invested', 'invested amount', 'invested value']

const VALUE_ALIASES = ['current value', 'value', 'cur val', 'market value']

function resolveInstrumentName(row) {
  return pickField(row, SYMBOL_ALIASES)
}

function buildHoldingFromRow(row, rowIndex) {
  const instrumentName = resolveInstrumentName(row)
  if (!instrumentName) {
    return {
      error: `Row ${rowIndex + 2}: missing symbol or instrument name.`,
    }
  }

  const quantity = parseNumericValue(pickField(row, QUANTITY_ALIASES))
  if (quantity == null || quantity <= 0) {
    return {
      error: `Row ${rowIndex + 2} (${instrumentName}): invalid quantity.`,
    }
  }

  const averageBuyPrice = parseNumericValue(pickField(row, AVG_PRICE_ALIASES))
  if (averageBuyPrice == null || averageBuyPrice <= 0) {
    return {
      error: `Row ${rowIndex + 2} (${instrumentName}): invalid average buy price.`,
    }
  }

  let totalInvested = parseNumericValue(pickField(row, INVESTED_ALIASES))
  if (totalInvested == null || totalInvested <= 0) {
    totalInvested =
      Math.round((quantity * averageBuyPrice + Number.EPSILON) * 100) / 100
  }

  const currentMarketPrice = parseNumericValue(
    pickField(row, LAST_PRICE_ALIASES),
  )
  let currentMarketValue = parseNumericValue(pickField(row, VALUE_ALIASES))
  if (
    (currentMarketValue == null || currentMarketValue <= 0) &&
    currentMarketPrice != null &&
    currentMarketPrice > 0
  ) {
    currentMarketValue =
      Math.round((quantity * currentMarketPrice + Number.EPSILON) * 100) / 100
  }

  return {
    holding: {
      instrumentName,
      stockSymbol: instrumentName,
      quantity,
      averageBuyPrice,
      totalInvested,
      currentMarketPrice:
        currentMarketPrice != null && currentMarketPrice > 0
          ? currentMarketPrice
          : null,
      currentMarketValue:
        currentMarketValue != null && currentMarketValue > 0
          ? currentMarketValue
          : null,
    },
  }
}

export function validateZerodhaHoldingsCsv(text) {
  const { headers } = parseCsvText(text)
  const hasSymbol = headers.some((header) => SYMBOL_ALIASES.includes(header))
  const hasQuantity = headers.some((header) =>
    QUANTITY_ALIASES.includes(header),
  )
  const hasAvgPrice = headers.some((header) =>
    AVG_PRICE_ALIASES.includes(header),
  )

  if (!hasSymbol || !hasQuantity || !hasAvgPrice) {
    throw new Error(
      'Unrecognized Zerodha holdings file. Expected columns such as Symbol, Quantity, and Average Price.',
    )
  }
}

export function parseZerodhaHoldingsCsv(text) {
  validateZerodhaHoldingsCsv(text)
  const { rows } = parseCsvText(text)

  const holdings = []
  const errors = []

  rows.forEach((row, index) => {
    const result = buildHoldingFromRow(row, index)
    if (result.error) {
      errors.push(result.error)
      return
    }
    holdings.push(result.holding)
  })

  if (holdings.length === 0) {
    throw new Error(
      errors[0] ?? 'No valid holdings were found in the Zerodha file.',
    )
  }

  return { holdings, errors, skippedRows: errors.length }
}

export function getZerodhaExpectedHeaders() {
  return [
    'Symbol',
    'Quantity',
    'Average Price',
    'Close Price',
    'Invested',
    'Current Value',
  ]
}
