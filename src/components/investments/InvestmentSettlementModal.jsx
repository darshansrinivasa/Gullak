import { useState } from 'react'
import { X } from 'lucide-react'
import Card from '../ui/Card'
import Button from '../ui/Button'
import Select from '../ui/Select'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'

export default function InvestmentSettlementModal({
  open,
  investment,
  amount,
  liquidAccounts = [],
  onClose,
  onSubmit,
  loading = false,
}) {
  const { formatCurrency } = useFormatCurrency()
  const [destinationAccountId, setDestinationAccountId] = useState('')
  const [error, setError] = useState('')

  if (!open || !investment) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!destinationAccountId) {
      setError('Select a destination account')
      return
    }
    setError('')
    try {
      await onSubmit(destinationAccountId)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not settle investment',
      )
    }
  }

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

      <Card className='relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto p-6'>
        <div className='mb-4 flex items-center justify-between'>
          <h2 className='text-lg font-semibold text-on-surface'>
            Transfer maturity proceeds
          </h2>
          <button
            type='button'
            onClick={onClose}
            className='rounded-lg p-2 text-on-surface-variant hover:bg-surface-low'
            aria-label='Close'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <p className='text-sm text-on-surface-variant'>
            Transfer proceeds from{' '}
            <span className='font-medium text-on-surface'>
              {investment.accountName}
            </span>{' '}
            to a bank account. The investment will be marked closed and excluded
            from active holdings.
          </p>

          <div className='rounded-lg border border-outline-variant bg-background px-3 py-2.5 '>
            <p className='text-xs font-medium uppercase tracking-wide text-on-surface-variant'>
              Settlement amount
            </p>
            <p className='mt-1 text-lg font-semibold tabular-nums text-on-surface'>
              {formatCurrency(amount)}
            </p>
          </div>

          <Select
            label='Transfer to account'
            name='destinationAccountId'
            value={destinationAccountId}
            onChange={(e) => setDestinationAccountId(e.target.value)}
            required
          >
            <option value=''>Select account…</option>
            {liquidAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.accountName}
                {account.providerName ? ` · ${account.providerName}` : ''}
              </option>
            ))}
          </Select>

          {error ? (
            <p className='text-sm text-error' role='alert'>
              {error}
            </p>
          ) : null}

          <div className='flex justify-end gap-2 pt-2'>
            <Button
              type='button'
              variant='secondary'
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type='submit' disabled={loading}>
              Transfer and close
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
