import { useMemo, useState } from 'react'
import { Calculator, X } from 'lucide-react'
import Card from '../ui/Card'
import Button from '../ui/Button'
import Input from '../ui/Input'
import Textarea from '../ui/Textarea'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { getOutstanding, isCreditCardAccount } from '../../utils/creditCard'

export default function ReconcileAccountDialog({
  open,
  account,
  onConfirm,
  onCancel,
  loading = false,
}) {
  const { formatCurrency } = useFormatCurrency()
  const isCreditCard = isCreditCardAccount(account)
  // For credit cards the user works in "outstanding owed" (a positive number),
  // while the stored balance is the negative of that.
  const currentValue = isCreditCard
    ? getOutstanding(account)
    : Number(account?.currentBalance ?? 0) || 0
  const [enteredValue, setEnteredValue] = useState(() => String(currentValue))
  const [reason, setReason] = useState(() => '')
  const [error, setError] = useState(() => '')

  const metrics = useMemo(() => {
    const entered = Number(enteredValue)
    const valid = enteredValue !== '' && !Number.isNaN(entered) && entered >= 0
    const diff = valid ? entered - currentValue : 0
    return {
      current: currentValue,
      entered: valid ? entered : null,
      valid,
      diff,
    }
  }, [currentValue, enteredValue])

  if (!open) return null

  const canConfirm = metrics.valid && !loading
  // Higher balance is good for liquid accounts; higher outstanding is bad for cards.
  const diffIsGood =
    metrics.diff === 0 ? null : metrics.diff > 0 ? !isCreditCard : isCreditCard

  const handleConfirm = async () => {
    if (!canConfirm) return
    setError('')
    try {
      await onConfirm({
        accountId: account.id,
        actualBalance: isCreditCard ? -metrics.entered : metrics.entered,
        reason,
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to reconcile account',
      )
    }
  }

  return (
    <div
      className='fixed inset-0 z-[70] flex items-center justify-center p-4'
      role='dialog'
      aria-modal='true'
      aria-labelledby='reconcile-account-title'
    >
      <button
        type='button'
        className='absolute inset-0 bg-black/60 backdrop-blur-sm'
        onClick={onCancel}
        aria-label='Close dialog'
      />

      <Card className='relative z-10 w-full max-w-lg p-6 shadow-xl'>
        <button
          type='button'
          onClick={onCancel}
          className='absolute right-4 top-4 rounded-lg p-2 text-on-surface-variant hover:bg-surface-low'
          aria-label='Close'
        >
          <X className='h-4 w-4' />
        </button>

        <div className='mb-4 flex items-start gap-3 pr-6'>
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-container text-on-primary-container'>
            <Calculator className='h-5 w-5' />
          </div>
          <div className='min-w-0'>
            <h2
              id='reconcile-account-title'
              className='text-lg font-semibold text-on-surface'
            >
              Reconcile account
            </h2>
            <p className='mt-1 text-sm text-on-surface-variant'>
              {isCreditCard
                ? 'Fix your app outstanding to match your latest statement for '
                : 'Fix your app balance to match the real-world balance for '}
              <span className='font-semibold text-on-surface'>
                {account?.accountName ?? 'this account'}
              </span>
              .
            </p>
          </div>
        </div>

        <div className='grid gap-4 sm:grid-cols-2'>
          <div className='rounded-lg border border-outline-variant bg-background p-3 '>
            <p className='text-sm font-medium text-on-surface'>
              {isCreditCard ? 'Current outstanding' : 'Current balance'}
            </p>
            <p className='mt-1 text-lg font-semibold text-on-surface'>
              {formatCurrency(metrics.current)}
            </p>
          </div>

          <Input
            label={
              isCreditCard ? 'Actual outstanding (₹)' : 'Actual balance (₹)'
            }
            name='actualBalance'
            type='number'
            min='0'
            step='0.01'
            value={enteredValue}
            onChange={(e) => setEnteredValue(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div className='mt-4 rounded-lg border border-outline-variant p-3 '>
          <p className='text-sm font-medium text-on-surface'>Difference</p>
          <p
            className={`mt-1 text-lg font-semibold ${
              diffIsGood === null
                ? 'text-on-surface'
                : diffIsGood
                  ? 'text-primary'
                  : 'text-error'
            }`}
          >
            {formatCurrency(metrics.diff)}
          </p>
          <p className='mt-1 text-xs text-on-surface-variant'>
            {isCreditCard
              ? 'This will overwrite the card outstanding and create an audit record.'
              : 'This will overwrite the account balance and create an audit record.'}
          </p>
        </div>

        <Textarea
          className='mt-4'
          label='Reason (optional)'
          name='reason'
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder='e.g. Statement import missed a cash withdrawal'
          rows={3}
        />

        {error ? <p className='mt-3 text-sm text-error'>{error}</p> : null}

        <div className='mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
          <Button
            type='button'
            variant='secondary'
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type='button' onClick={handleConfirm} disabled={!canConfirm}>
            {loading ? 'Reconciling…' : 'Reconcile Balance'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
