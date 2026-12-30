import { getAccountTypeLabel } from '../data/accountTypes'

/** Dropdown label — bank then account, e.g. "Canara [Primary]" */
export function formatAccountOptionLabel(account) {
  if (!account) return '—'
  const accountName = account.accountName?.trim() || '—'
  const bank = getBankLabel(account)
  return bank ? `${bank} [${accountName}]` : accountName
}

function getBankLabel(account) {
  const provider = account.providerName?.trim()
  if (provider) return provider
  const typeLabel = getAccountTypeLabel(account.accountType)
  if (!typeLabel) return null
  return typeLabel.split(/\s+/)[0]
}

/** Short account name for tables and transfer labels */
export function formatAccountName(account) {
  if (!account) return '—'
  return account.accountName || '—'
}

/** Movement row label, e.g. "HDFC Salary → Canara Savings" */
export function formatTransferLabel(fromName, toName) {
  return `${fromName} → ${toName}`
}

/** Directional label for withdrawal/deposit/transfer rows */
export function formatMovementAccountLabel(fromName, toName, movementLabel) {
  return `${movementLabel}: ${fromName} → ${toName}`
}
