import { X } from 'lucide-react'
import Card from '../ui/Card'
import InvestmentForm from './InvestmentForm'

export default function InvestmentModal({
  open,
  title,
  initial,
  liquidAccounts = [],
  goals = [],
  existingAccounts = [],
  createAccount,
  updateAccount,
  onClose,
  onSubmit,
  onSyncComplete,
  onPortfolioSyncFinish,
  submitLabel,
  loading = false,
  error = '',
}) {
  if (!open) return null

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-4'
      role='dialog'
      aria-modal='true'
    >
      <button
        type='button'
        className='absolute inset-0 bg-black/60 backdrop-blur-sm'
        onClick={onClose}
        aria-label='Close'
      />

      <Card className='relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto p-6'>
        <div className='mb-4 flex items-center justify-between'>
          <h2 className='text-lg font-semibold text-on-surface'>{title}</h2>
          <button
            type='button'
            onClick={onClose}
            className='rounded-lg p-2 text-on-surface-variant hover:bg-surface-low'
            aria-label='Close'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        {error ? (
          <p className='mb-3 text-sm text-error' role='alert'>
            {error}
          </p>
        ) : null}

        <InvestmentForm
          key={initial?.id ?? 'new'}
          initial={initial}
          liquidAccounts={liquidAccounts}
          goals={goals}
          existingAccounts={existingAccounts}
          createAccount={createAccount}
          updateAccount={updateAccount}
          onSubmit={onSubmit}
          onCancel={onClose}
          onSyncComplete={onSyncComplete}
          onPortfolioSyncFinish={onPortfolioSyncFinish}
          submitLabel={submitLabel}
          loading={loading}
        />

      </Card>
    </div>
  )
}
