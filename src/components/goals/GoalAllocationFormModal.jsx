import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import Card from '../ui/Card'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Button from '../ui/Button'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'

function sumAllocatedForAccount(
  summaries,
  accountId,
  excludeAllocationId = null,
) {
  let total = 0
  for (const goal of summaries) {
    for (const alloc of goal.allocations ?? []) {
      if (alloc.accountId === accountId && alloc.id !== excludeAllocationId) {
        total += Number(alloc.allocatedAmount) || 0
      }
    }
  }
  return total
}

export default function GoalAllocationFormModal({
  goal,
  liquidAccounts = [],
  summaries = [],
  initial = null,
  onClose,
  onSubmit,
  loading = false,
  submitError = '',
}) {
  const { formatCurrency } = useFormatCurrency()
  const [accountId, setAccountId] = useState(() => initial?.accountId ?? '')
  const [amount, setAmount] = useState(() =>
    initial != null ? String(initial.allocatedAmount ?? '') : '',
  )
  const [notes, setNotes] = useState(() => initial?.notes ?? '')
  const [error, setError] = useState('')

  const allocatedAccountIds = useMemo(
    () => new Set((goal.allocations ?? []).map((a) => a.accountId)),
    [goal.allocations],
  )

  const selectableAccounts = useMemo(() => {
    if (initial) {
      return liquidAccounts.filter((a) => a.id === initial.accountId)
    }
    return liquidAccounts.filter((a) => !allocatedAccountIds.has(a.id))
  }, [liquidAccounts, allocatedAccountIds, initial])

  const selectedAccount = liquidAccounts.find((a) => a.id === accountId)
  const accountBalance = Number(selectedAccount?.currentBalance) || 0
  const alreadyAllocated = accountId
    ? sumAllocatedForAccount(summaries, accountId, initial?.id ?? null)
    : 0
  const availableToAllocate = Math.max(0, accountBalance - alreadyAllocated)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!accountId) {
      setError('Select an account')
      return
    }

    const amt = Number(amount)
    const existingAmount = Number(initial?.allocatedAmount) || 0
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a positive amount to allocate')
      return
    }
    const isIncreasing = initial != null && amt > existingAmount
    if (isIncreasing || !initial) {
      if (amt > accountBalance) {
        setError('Amount cannot exceed the account balance')
        return
      }
      if (amt > availableToAllocate) {
        setError(
          'Amount exceeds available balance after other goal allocations',
        )
        return
      }
    }

    onSubmit({
      goalId: goal.id,
      accountId,
      allocatedAmount: amt,
      notes: notes.trim(),
    })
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
            {initial ? 'Edit allocation' : 'Allocate funds'}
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

        <p className='mb-4 text-sm text-on-surface-variant'>
          Reserve a portion of <span className='font-medium'>{goal.name}</span>{' '}
          from a bank or cash account. This is informational only — no money is
          moved.
        </p>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <Select
            label='Account'
            name='accountId'
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            required
            disabled={Boolean(initial)}
          >
            <option value=''>Select account…</option>
            {selectableAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.accountName}
                {acc.providerName ? ` · ${acc.providerName}` : ''}
              </option>
            ))}
          </Select>

          {selectedAccount ? (
            <div className='rounded-lg bg-background px-3 py-2 text-sm '>
              <p className='text-on-surface-variant'>
                Account balance:{' '}
                <span className='font-semibold text-on-surface'>
                  {formatCurrency(accountBalance)}
                </span>
              </p>
              {alreadyAllocated > 0 ? (
                <p className='mt-1 text-xs text-on-surface-variant'>
                  Available to allocate: {formatCurrency(availableToAllocate)}{' '}
                  (after other goal reservations)
                </p>
              ) : null}
            </div>
          ) : null}

          <Input
            label='Amount to allocate (₹)'
            type='number'
            min='0.01'
            step='0.01'
            max={availableToAllocate > 0 ? availableToAllocate : undefined}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />

          <Input
            label='Notes (optional)'
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder='e.g. Emergency house fund portion'
          />

          {error || submitError ? (
            <p className='text-sm text-error' role='alert'>
              {error || submitError}
            </p>
          ) : null}

          <div className='flex gap-2 pt-2'>
            <Button
              type='submit'
              disabled={loading || selectableAccounts.length === 0}
            >
              {initial ? 'Save changes' : 'Save allocation'}
            </Button>
            <Button type='button' variant='secondary' onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
