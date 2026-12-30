import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { fetchCloudProfile } from '../platform/web/fetchCloudProfile'
import CreateUser from './users/CreateUser'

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
 * Finds the finance profile of the signed-in Google account.
 * Shows first-time setup when there is none, then renders children with the profile.
 */
export default function WebProfileGate({ children }) {
  const { user, signOut } = useAuth()
  const authUserId = user?.id
  // Keyed by account, so one account's result is never shown to another.
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!authUserId) return undefined
    let cancelled = false

    fetchCloudProfile(authUserId)
      .then((profile) => {
        if (!cancelled) setResult({ authUserId, profile })
      })
      .catch((err) => {
        if (cancelled) return
        setResult({
          authUserId,
          error: err instanceof Error ? err.message : 'Profile lookup failed.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [authUserId])

  if (!result || result.authUserId !== authUserId) {
    return (
      <Screen title='Checking your profile'>
        <p>Looking up the finance profile linked to this Google account.</p>
      </Screen>
    )
  }

  if (result.error) {
    return (
      <Screen title='Profile lookup failed'>
        <p>{result.error}</p>
        <p className='mt-3'>
          If this is a new installation, check that supabase/setup.sql was run.
        </p>
        <button
          type='button'
          onClick={signOut}
          className='mt-6 rounded bg-surface-container px-4 py-2 text-sm text-on-surface'
        >
          Sign out
        </button>
      </Screen>
    )
  }

  if (!result.profile) {
    return (
      <CreateUser
        onCreated={(profile) => setResult({ authUserId, profile })}
        onSignOut={signOut}
      />
    )
  }

  return children(result.profile)
}
