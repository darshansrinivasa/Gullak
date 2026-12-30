import { useState } from 'react'
import GullakIcon from '../../components/ui/GullakIcon'
import OnboardingForm from '../../components/users/OnboardingForm'
import { createUser } from '../../services/userApi'

/** First sign-in: create the profile and first account, then hand the profile back. */
export default function CreateUser({ onCreated, onSignOut }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async (data) => {
    setLoading(true)
    setError('')
    try {
      onCreated(await createUser(data))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your profile.')
      setLoading(false)
    }
  }

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-background via-surface-low to-surface-container px-4 py-12'>
      <div className='mb-8 text-center'>
        <div className='mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-on-primary shadow-kl-lg'>
          <GullakIcon className='h-9 w-9' />
        </div>
        <h1 className='text-headline-page text-on-surface'>
          Welcome to Gullak
        </h1>
        <p className='mt-2 max-w-sm text-body-md text-on-surface-variant'>
          Create your profile and first account. Your data is saved in your own
          database and linked to your Google account.
        </p>
      </div>

      {error ? (
        <p
          className='mb-4 w-full max-w-md rounded bg-error-container px-3 py-2 text-sm text-on-error-container'
          role='alert'
        >
          {error}
        </p>
      ) : null}

      <OnboardingForm
        onSubmit={handleCreate}
        submitLabel={loading ? 'Setting up…' : 'Get started'}
        loading={loading}
      />

      <button
        type='button'
        onClick={onSignOut}
        disabled={loading}
        className='mt-6 text-sm text-on-surface-variant underline'
      >
        Use a different Google account
      </button>
    </div>
  )
}
