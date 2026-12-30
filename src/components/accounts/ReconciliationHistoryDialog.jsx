import { History, X } from 'lucide-react'
import Card from '../ui/Card'
import Button from '../ui/Button'
import { formatDate } from '../../utils/format'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { isCreditCardAccount } from '../../utils/creditCard'

export default function ReconciliationHistoryDialog({
  open,
  account,
  rows = [],
  loading = false,
  onClose,
}) {
  const { formatCurrency } = useFormatCurrency()
  const isCreditCard = isCreditCardAccount(account)
  if (!open) return null

  return (
    <div
      className='fixed inset-0 z-[70] flex items-center justify-center p-4'
      role='dialog'
      aria-modal='true'
      aria-labelledby='reconciliation-history-title'
    >
      <button
        type='button'
        className='absolute inset-0 bg-black/60 backdrop-blur-sm'
        onClick={onClose}
        aria-label='Close dialog'
      />

      <Card className='relative z-10 w-full max-w-2xl p-6 shadow-xl'>
        <button
          type='button'
          onClick={onClose}
          className='absolute right-4 top-4 rounded-lg p-2 text-on-surface-variant hover:bg-surface-low'
          aria-label='Close'
        >
          <X className='h-4 w-4' />
        </button>

        <div className='mb-4 flex items-start gap-3 pr-6'>
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-container text-on-primary-container '>
            <History className='h-5 w-5' />
          </div>
          <div className='min-w-0'>
            <h2
              id='reconciliation-history-title'
              className='text-lg font-semibold text-on-surface'
            >
              Reconciliation history
            </h2>
            <p className='mt-1 text-sm text-on-surface-variant'>
              {account?.accountName ?? 'Account'}
            </p>
          </div>
        </div>

        {loading ? (
          <p className='text-sm text-on-surface-variant'>Loading…</p>
        ) : rows.length === 0 ? (
          <div className='rounded-lg border border-dashed border-outline-variant p-8 text-center '>
            <p className='text-sm font-medium text-on-surface'>
              No reconciliations yet
            </p>
            <p className='mt-1 text-sm text-on-surface-variant'>
              Reconciliations show every balance correction made to this
              account.
            </p>
          </div>
        ) : (
          <div className='overflow-hidden rounded-xl border border-outline-variant'>
            <div className='grid grid-cols-12 gap-2 bg-background px-4 py-2 text-xs font-semibold uppercase tracking-wide text-on-surface-variant '>
              <div className='col-span-3'>Date</div>
              <div className='col-span-3'>Old</div>
              <div className='col-span-3'>
                {isCreditCard ? 'New' : 'Actual'}
              </div>
              <div className='col-span-3 text-right'>Difference</div>
            </div>
            <div className='divide-y divide-outline-variant'>
              {rows.map((r) => {
                // Credit cards store outstanding as a negative balance — show the
                // owed amount (and treat a rising balance as "more debt").
                const displayOld = isCreditCard ? -r.oldBalance : r.oldBalance
                const displayActual = isCreditCard
                  ? -r.actualBalance
                  : r.actualBalance
                const displayDiff = isCreditCard ? -r.difference : r.difference
                const diffIsGood =
                  displayDiff === 0
                    ? null
                    : displayDiff > 0
                      ? !isCreditCard
                      : isCreditCard
                return (
                  <div key={r.id} className='px-4 py-3'>
                    <div className='grid grid-cols-12 items-center gap-2'>
                      <div className='col-span-3 text-sm text-on-surface'>
                        {formatDate(r.createdAt)}
                      </div>
                      <div className='col-span-3 text-sm text-on-surface'>
                        {formatCurrency(displayOld)}
                      </div>
                      <div className='col-span-3 text-sm text-on-surface'>
                        {formatCurrency(displayActual)}
                      </div>
                      <div
                        className={`col-span-3 text-right text-sm font-semibold ${
                          diffIsGood === null
                            ? 'text-on-surface'
                            : diffIsGood
                              ? 'text-primary'
                              : 'text-error'
                        }`}
                      >
                        {formatCurrency(displayDiff)}
                      </div>
                    </div>
                    {r.reason ? (
                      <p className='mt-2 text-xs text-on-surface-variant'>
                        {r.reason}
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className='mt-6 flex justify-end'>
          <Button type='button' variant='secondary' onClick={onClose}>
            Close
          </Button>
        </div>
      </Card>
    </div>
  )
}
