import { useEffect, useState } from 'react'
import { loadFinanceSnapshot } from './financeReads'
import { subscribeFinanceQueryError } from './queryErrors'

function Screen({ title, children }) {
  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-background px-4'>
      <div className='w-full max-w-md text-center'>
        <h1 className='text-headline-page text-on-surface'>{title}</h1>
        <div className='mt-3 text-body-md text-on-surface-variant'>{children}</div>
      </div>
    </div>
  )
}

/**
 * Loads the signed-in profile's finance rows once, then mounts the existing pages.
 * A failed query stays on this screen instead of an empty dashboard.
 */
export default function WebDataGate({ children }) {
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [queryError, setQueryError] = useState(null)

  useEffect(() => {
    let cancelled = false
    loadFinanceSnapshot()
      .then(() => {
        if (!cancelled) setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Your data failed to load.')
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => subscribeFinanceQueryError(setQueryError), [])

  if (status === 'loading') {
    return (
      <Screen title='Loading your records'>
        <p>Reading accounts, transactions, and the rest of this profile.</p>
      </Screen>
    )
  }

  if (status === 'error') {
    return (
      <Screen title='Your data could not be loaded'>
        <p>{error}</p>
        <p className='mt-3'>Nothing was changed. Refresh the page after signing in again.</p>
      </Screen>
    )
  }

  return (
    <>
      {queryError ? (
        <div
          className='border-b border-error/30 bg-error-container px-4 py-2 text-center text-sm text-on-error-container'
          role='alert'
        >
          {queryError}
        </div>
      ) : null}
      {children}
    </>
  )
}
