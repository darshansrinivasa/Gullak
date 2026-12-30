// In the order they appear on the Investments page.
export const INVESTMENT_SECTIONS = {
  stocks: { typeFilter: 'stocks', label: 'Stocks', color: 'var(--kl-primary)' },
  mutualFunds: {
    typeFilter: 'mutual_fund',
    label: 'Mutual funds',
    color: 'var(--kl-secondary)',
  },
  fd: { typeFilter: 'fd', label: 'Fixed deposits', color: 'var(--chart-cat-1)' },
  rd: {
    typeFilter: 'rd',
    label: 'Recurring deposits',
    color: 'var(--chart-cat-4)',
  },
  gold: { typeFilter: 'gold', label: 'Gold', color: 'var(--kl-warning)' },
  other: { typeFilter: 'other', label: 'Other', color: 'var(--chart-cat-6)' },
}

export const OVERVIEW_SECTION_KEYS = Object.keys(INVESTMENT_SECTIONS)

const URL_SECTION_TO_KEY = {
  stocks: 'stocks',
  fd: 'fd',
  rd: 'rd',
  gold: 'gold',
  'mutual-funds': 'mutualFunds',
  mutual_fund: 'mutualFunds',
  other: 'other',
}

export function sectionKeyFromUrlParam(param) {
  if (!param) return null
  return URL_SECTION_TO_KEY[param] ?? null
}

function searchableFields(row, sectionKey) {
  switch (sectionKey) {
    case 'stocks':
      return [row.stockName, row.platform, row.symbol, row.goalName]
    case 'fd':
    case 'rd':
      return [row.name, row.bank, row.goalName]
    default:
      return [row.name, row.provider, row.goalName, row.accountType]
  }
}

export function holdingMatchesQuery(row, query, sectionKey) {
  const q = (query ?? '').trim().toLowerCase()
  if (!q) return true
  return searchableFields(row, sectionKey).some((field) =>
    String(field ?? '')
      .toLowerCase()
      .includes(q),
  )
}

/** Keep only holdings that match the search and type. */
export function filterInvestmentOverview(
  overview = {},
  { query = '', typeFilter = '' } = {},
) {
  return Object.fromEntries(
    OVERVIEW_SECTION_KEYS.map((key) => [
      key,
      typeFilter && typeFilter !== INVESTMENT_SECTIONS[key].typeFilter
        ? []
        : (overview[key] ?? []).filter((row) =>
            holdingMatchesQuery(row, query, key),
          ),
    ]),
  )
}
