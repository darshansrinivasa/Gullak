import { useEffect, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Input from '../ui/Input'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'

export default function AdjustOpeningBalanceDialog({
  open,
  accountName = 'this account',
  openingBalance = 0,
  currentBalance = 0,
  hasTransactions = false,
  onConfirm,
  onCancel,
  loading = false,
  error = '',
}) {
  const { formatCurrency } = useFormatCurrency()
  const [value, setValue] = useState('')
  const [confirmedWarning, setConfirmedWarning] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (open) {
      setValue(String(openingBalance ?? 0))
      setConfirmedWarning(false)
      setSubmitError('')
    }
  }, [open, openingBalance])

  if (!open) return null

  const balance = Number(value)
  const valid = value !== '' && !Number.isNaN(balance) && balance >= 0
  const unchanged = valid && balance === Number(openingBalance)
  const needsWarningConfirm = hasTransactions && !confirmedWarning
  const canConfirm = valid && !loading && !unchanged && !needsWarningConfirm

  const handleCancel = () => {
    setValue('')
    setConfirmedWarning(false)
    onCancel()
  }

  const handleConfirm = async () => {
    if (!canConfirm) return
    setSubmitError('')
    try {
      await onConfirm(balance)
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not update opening balance',
      )
    }
  }

  return (
    <div
      className='fixed inset-0 z-[60] flex items-center justify-center p-4'
      role='alertdialog'
      aria-modal='true'
      aria-labelledby='adjust-opening-balance-title'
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
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning'>
            <AlertTriangle className='h-5 w-5' aria-hidden />
          </div>
          <div className='min-w-0 flex-1 pr-6'>
            <h2
              id='adjust-opening-balance-title'
              className='text-lg font-semibold text-on-surface'
            >
              Adjust opening balance
            </h2>
            <p className='mt-2 text-sm text-on-surface-variant'>
              Correct the opening balance for{' '}
              <span className='font-semibold text-on-surface'>
                {accountName}
              </span>
              . This updates the stored opening balance only — not the current
              balance, transactions, or reconciliation history.
            </p>
            <p className='mt-2 text-xs text-on-surface-variant'>
              Opening balance: {formatCurrency(openingBalance)} · Current
              balance: {formatCurrency(currentBalance)}
            </p>

            {hasTransactions ? (
              <div className='mt-3 space-y-3'>
                <p className='rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-on-surface'>
                  Changing the opening balance may affect historical reports and
                  account growth calculations.
                </p>
                <label className='flex cursor-pointer items-start gap-3 rounded-lg border border-outline-variant p-3 '>
                  <input
                    type='checkbox'
                    checked={confirmedWarning}
                    onChange={(e) => setConfirmedWarning(e.target.checked)}
                    className='mt-0.5 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary'
                  />
                  <span className='text-sm text-on-surface-variant'>
                    I understand this may affect historical reports and want to
                    continue.
                  </span>
                </label>
              </div>
            ) : null}

            <div className='mt-4'>
              <Input
                label='New opening balance (₹)'
                name='openingBalance'
                type='number'
                min='0'
                step='0.01'
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>
        </div>

        {error || submitError ? (
          <p className='mt-3 text-sm text-error' role='alert'>
            {error || submitError}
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
          <Button type='button' onClick={handleConfirm} disabled={!canConfirm}>
            {loading ? 'Saving…' : 'Save opening balance'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
