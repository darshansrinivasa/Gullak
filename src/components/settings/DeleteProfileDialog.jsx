import { useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Input from '../ui/Input'

const CONFIRM_TEXT = 'DELETE'

export default function DeleteProfileDialog({
  open,
  profileName = 'this profile',
  onConfirm,
  onCancel,
  loading = false,
  error = '',
}) {
  const [confirmValue, setConfirmValue] = useState('')

  if (!open) return null

  const canConfirm = confirmValue === CONFIRM_TEXT && !loading

  const handleCancel = () => {
    setConfirmValue('')
    onCancel()
  }

  const handleConfirm = () => {
    if (!canConfirm) return
    onConfirm()
    setConfirmValue('')
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-4'
      role='alertdialog'
      aria-modal='true'
      aria-labelledby='delete-profile-title'
    >
      <button
        type='button'
        className='absolute inset-0 bg-black/60 backdrop-blur-sm'
        onClick={handleCancel}
        aria-label='Close dialog'
      />

      <Card className='relative z-10 w-full max-w-md p-6 shadow-xl'>
        <button
          type='button'
          onClick={handleCancel}
          className='absolute right-4 top-4 rounded-lg p-2 text-on-surface-variant hover:bg-surface-low'
          aria-label='Close'
        >
          <X className='h-4 w-4' />
        </button>

        <div className='flex gap-4'>
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-error-container/20 text-error'>
            <AlertTriangle className='h-5 w-5' aria-hidden />
          </div>
          <div className='min-w-0 flex-1 pr-6'>
            <h2
              id='delete-profile-title'
              className='text-lg font-semibold text-on-surface'
            >
              Delete profile?
            </h2>
            <p className='mt-2 text-sm text-on-surface-variant'>
              This will permanently delete{' '}
              <span className='font-semibold text-on-surface'>
                {profileName}
              </span>{' '}
              and all of its data — accounts, transactions,
              investments, budgets, goals, and preferences.
            </p>
            <p className='mt-2 text-sm text-on-surface-variant'>
              Download your data first if you may need it later.
            </p>
            <p className='mt-2 rounded-lg border border-error/30 bg-error-container px-3 py-2 text-sm font-medium text-on-error-container'>
              This action cannot be undone.
            </p>
            <div className='mt-4'>
              <Input
                label={`Type ${CONFIRM_TEXT} to confirm`}
                value={confirmValue}
                onChange={(e) => setConfirmValue(e.target.value)}
                placeholder={CONFIRM_TEXT}
                autoComplete='off'
                spellCheck={false}
              />
            </div>
          </div>
        </div>

        {error ? (
          <p className='mt-3 text-sm text-error' role='alert'>
            {error}
          </p>
        ) : null}

        <div className='mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
          <Button
            type='button'
            variant='secondary'
            onClick={handleCancel}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type='button'
            variant='danger'
            onClick={handleConfirm}
            disabled={!canConfirm}
          >
            {loading ? 'Deleting…' : 'Delete profile'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
