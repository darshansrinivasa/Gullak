const listeners = new Set()

export function publishFinanceQueryError(error) {
  const message = error instanceof Error ? error.message : String(error || 'Your data failed to load.')
  for (const listener of listeners) listener(message)
}

export function subscribeFinanceQueryError(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
