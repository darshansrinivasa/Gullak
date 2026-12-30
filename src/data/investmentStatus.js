export const INVESTMENT_STATUS = {
  ACTIVE: 'active',
  MATURED: 'matured',
  CLOSED: 'closed',
}

export const INVESTMENT_STATUS_LABELS = {
  active: 'Active',
  matured: 'Matured',
  closed: 'Closed',
}

export function getInvestmentStatus(account) {
  return account?.investmentStatus ?? INVESTMENT_STATUS.ACTIVE
}

export function isActiveInvestment(account) {
  return getInvestmentStatus(account) === INVESTMENT_STATUS.ACTIVE
}

export function isMaturedInvestment(account) {
  return getInvestmentStatus(account) === INVESTMENT_STATUS.MATURED
}

export function isClosedInvestment(account) {
  return getInvestmentStatus(account) === INVESTMENT_STATUS.CLOSED
}

export function isFdOrRd(account) {
  return account?.accountType === 'fd' || account?.accountType === 'rd'
}

export function filterActiveHoldings(accounts) {
  return (accounts ?? []).filter((a) => !isClosedInvestment(a))
}
