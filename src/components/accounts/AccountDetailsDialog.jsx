import { useEffect, useState } from 'react'
import {
  History,
  Pencil,
  Receipt,
  Scale,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import Toggle from '../settings/Toggle'
import Button from '../ui/Button'
import Card from '../ui/Card'
import AccountInformationCard from './AccountInformationCard'
import { getAccountTypeLabel } from '../../data/accountTypes'
import {
  accountHasTransactions,
  updateOpeningBalance,
} from '../../services/accountApi'
import {
  fetchLatestReconciliation,
  fetchReconciliationCount,
} from '../../services/reconciliationApi'
import AdjustOpeningBalanceDialog from './AdjustOpeningBalanceDialog'

export default function AccountDetailsDialog({
  open,
  account,
  onClose,
  onReconcile,
  onViewReconciliationHistory,
  onEdit,
  onDelete,
  onToggleInclude,
  onViewTransactions,
  onAccountUpdated,
  monthSpend = null,
  error = '',
}) {
  const [latestReconciliation, setLatestReconciliation] = useState(null)
  const [reconciliationCount, setReconciliationCount] = useState(0)
  const [loadingMeta, setLoadingMeta] = useState(false)
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [hasTransactions, setHasTransactions] = useState(false)
  const [adjustSaving, setAdjustSaving] = useState(false)
  const [adjustError, setAdjustError] = useState('')

  useEffect(() => {
    if (!open || !account?.id) return

    let cancelled = false
    setLoadingMeta(true)

    Promise.all([
      fetchLatestReconciliation(account.id, { userId: account.userId }),
      fetchReconciliationCount(account.id, { userId: account.userId }),
      accountHasTransactions(account.id),
    ])
      .then(([latest, count, tx]) => {
        if (cancelled) return
        setLatestReconciliation(latest)
        setReconciliationCount(count)
        setHasTransactions(Boolean(tx))
      })
      .finally(() => {
        if (!cancelled) setLoadingMeta(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, account?.id, account?.userId])

  if (!open || !account) return null

  const handleAdjustConfirm = async (newOpeningBalance) => {
    setAdjustSaving(true)
    setAdjustError('')
    try {
      const updated = await updateOpeningBalance(account.id, newOpeningBalance)
      setAdjustOpen(false)
      await onAccountUpdated?.(updated)
    } catch (err) {
      setAdjustError(
        err instanceof Error ? err.message : 'Could not update opening balance',
      )
    } finally {
      setAdjustSaving(false)
    }
  }

  return (
    <>
      <div
        className='fixed inset-0 z-50 flex items-center justify-center p-4'
        role='dialog'
        aria-modal='true'
        aria-labelledby='account-details-title'
      >
        <button
          type='button'
          className='absolute inset-0 bg-black/60 backdrop-blur-sm'
          onClick={onClose}
          aria-label='Close dialog'
        />

        <Card className='relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto p-6'>
          <div className='mb-4 flex items-start justify-between gap-3'>
            <div>
              <h2
                id='account-details-title'
                className='text-lg font-semibold text-on-surface'
              >
                {account.accountName}
              </h2>
              <p className='mt-0.5 text-sm text-on-surface-variant'>
                {getAccountTypeLabel(account.accountType)}
                {account.providerName ? ` · ${account.providerName}` : ''}
              </p>
            </div>
            <button
              type='button'
              onClick={onClose}
              className='rounded-lg p-2 text-on-surface-variant hover:bg-surface-low'
              aria-label='Close'
            >
              <X className='h-5 w-5' />
            </button>
          </div>

          {loadingMeta ? (
            <p className='mb-4 text-sm text-on-surface-variant'>
              Loading account information…
            </p>
          ) : (
            <AccountInformationCard
              account={account}
              latestReconciliation={latestReconciliation}
              reconciliationCount={reconciliationCount}
              monthSpend={monthSpend}
            />
          )}

          <div className='mt-4 flex items-center justify-between gap-4 rounded-lg bg-surface-container px-4 py-3'>
            <div>
              <p className='text-sm font-medium text-on-surface'>
                Count in net worth
              </p>
              <p className='text-xs text-on-surface-variant'>
                Turn off to leave this account out of your totals.
              </p>
            </div>
            <Toggle
              id='account-include-in-total'
              label='Count in net worth'
              checked={account.includeInTotal}
              onChange={() => onToggleInclude?.(account)}
            />
          </div>

          {error ? (
            <p className='mt-3 text-sm text-error' role='alert'>
              {error}
            </p>
          ) : null}

          <div className='mt-5 grid gap-2 sm:grid-cols-2'>
            <Button
              className='sm:col-span-2'
              onClick={() => onViewTransactions?.(account)}
            >
              <Receipt className='h-4 w-4' aria-hidden />
              View transactions
            </Button>
            <Button variant='secondary' onClick={() => onEdit?.(account)}>
              <Pencil className='h-4 w-4' aria-hidden />
              Edit account
            </Button>
            <Button variant='secondary' onClick={() => onReconcile?.(account)}>
              <Scale className='h-4 w-4' aria-hidden />
              Reconcile balance
            </Button>
            <Button variant='secondary' onClick={() => setAdjustOpen(true)}>
              <SlidersHorizontal className='h-4 w-4' aria-hidden />
              Opening balance
            </Button>
            <Button
              variant='secondary'
              onClick={() => onViewReconciliationHistory?.(account)}
            >
              <History className='h-4 w-4' aria-hidden />
              Reconcile history
            </Button>
            <Button
              variant='ghost'
              className='text-error!  sm:col-span-2'
              onClick={() => onDelete?.(account)}
            >
              <Trash2 className='h-4 w-4' aria-hidden />
              Delete account
            </Button>
          </div>
        </Card>
      </div>

      <AdjustOpeningBalanceDialog
        open={adjustOpen}
        accountName={account.accountName}
        openingBalance={account.openingBalance}
        currentBalance={account.currentBalance}
        hasTransactions={hasTransactions}
        onConfirm={handleAdjustConfirm}
        onCancel={() => {
          setAdjustOpen(false)
          setAdjustError('')
        }}
        loading={adjustSaving}
        error={adjustError}
      />
    </>
  )
}
