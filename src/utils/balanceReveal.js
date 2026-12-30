// Who has tapped "Show balance" since the app was opened. Kept in memory on
// purpose: with "Hide balances on open", a reload must hide them again.
let revealedFor = null

export function areBalancesRevealed(userId) {
  return Boolean(userId) && revealedFor === userId
}

export function setBalancesRevealed(userId, revealed) {
  revealedFor = revealed ? userId : null
}
