import { useMemo, useState } from 'react'
import { Check, Link2, X } from 'lucide-react'
import Card from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import { getAccountTypeLabel } from '../../data/accountTypes'
import { getInvestmentAccountValue } from '../../utils/investmentAccountValue'

const FILTERS = {
  ALL: 'all',
  UNLINKED: 'unlinked',
  LINKED: 'linked',
}

function sortInvestments(items) {
  return [...items].sort((a, b) =>
    (a.accountName ?? '').localeCompare(b.accountName ?? '', undefined, {
      sensitivity: 'base',
    }),
  )
}

export default function LinkInvestmentsModal({
  goal,
  investments = [],
  onClose,
  onLink,
  loading = false,
  error = '',
}) {
  const { formatCurrency } = useFormatCurrency()
  const [filter, setFilter] = useState(FILTERS.ALL)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    let list = investments

    if (filter === FILTERS.UNLINKED) {
      list = list.filter((inv) => !inv.goalId)
    } else if (filter === FILTERS.LINKED) {
      list = list.filter((inv) => Boolean(inv.goalId))
    }

    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter((inv) => {
        const haystack = [
          inv.accountName,
          inv.providerName,
          getAccountTypeLabel(inv.accountType),
          inv.goalName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(q)
      })
    }

    return sortInvestments(list)
  }, [investments, filter, query])

  const counts = useMemo(
    () => ({
      all: investments.length,
      unlinked: investments.filter((inv) => !inv.goalId).length,
      linked: investments.filter((inv) => Boolean(inv.goalId)).length,
    }),
    [investments],
  )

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

      <Card className='relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden p-0'>
        <div className='border-b border-outline-variant/50 px-6 py-5 '>
          <div className='flex items-start justify-between gap-3'>
            <div className='min-w-0'>
              <h2 className='text-lg font-semibold text-on-surface'>
                Link investments
              </h2>
              <p className='mt-1 text-sm text-on-surface-variant'>
                Assign holdings to{' '}
                <span className='font-medium'>{goal.name}</span>. This only
                updates the relationship — no money is moved.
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

          {error ? (
            <p className='mt-3 text-sm text-error' role='alert'>
              {error}
            </p>
          ) : null}

          <div className='mt-4 flex flex-wrap gap-2'>
            {[
              { id: FILTERS.ALL, label: 'All', count: counts.all },
              {
                id: FILTERS.UNLINKED,
                label: 'Unlinked',
                count: counts.unlinked,
              },
              { id: FILTERS.LINKED, label: 'Linked', count: counts.linked },
            ].map((tab) => (
              <button
                key={tab.id}
                type='button'
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  filter === tab.id
                    ? 'bg-secondary/10 text-secondary'
                    : 'bg-surface-low text-on-surface-variant hover:bg-surface-container '
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <input
            type='search'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search by name, type, or broker…'
            className='mt-3 w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 '
          />
        </div>

        <div className='min-h-0 flex-1 overflow-y-auto px-6 py-4'>
          {filtered.length === 0 ? (
            <p className='rounded-lg border border-dashed border-outline-variant px-4 py-8 text-center text-sm text-on-surface-variant '>
              {investments.length === 0
                ? 'No investments found. Add holdings from the Investments page first.'
                : 'No investments match this filter.'}
            </p>
          ) : (
            <ul className='space-y-2'>
              {filtered.map((inv) => {
                const linkedHere = inv.goalId === goal.id
                const linkedElsewhere = inv.goalId && inv.goalId !== goal.id
                const currentValue = getInvestmentAccountValue(inv)

                return (
                  <li
                    key={inv.id}
                    className={`rounded-lg border px-3 py-3 ${
                      linkedHere
                        ? 'border-primary/20 bg-primary/10'
                        : 'border-outline-variant/50 bg-background/40 '
                    }`}
                  >
                    <div className='flex flex-wrap items-start justify-between gap-3'>
                      <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <p className='truncate font-medium text-on-surface'>
                            {inv.accountName}
                          </p>
                          <Badge variant='investment'>
                            {getAccountTypeLabel(inv.accountType)}
                          </Badge>
                        </div>
                        {inv.providerName ? (
                          <p className='mt-0.5 truncate text-xs text-on-surface-variant'>
                            {inv.providerName}
                          </p>
                        ) : null}
                        <dl className='mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3'>
                          <div>
                            <dt className='text-xs text-on-surface-variant'>
                              Current value
                            </dt>
                            <dd className='font-semibold tabular-nums text-on-surface'>
                              {formatCurrency(currentValue)}
                            </dd>
                          </div>
                          <div className='sm:col-span-2'>
                            <dt className='text-xs text-on-surface-variant'>
                              Current goal
                            </dt>
                            <dd className='font-medium text-on-surface '>
                              {linkedHere ? (
                                <span className='text-primary'>
                                  {goal.name} (this goal)
                                </span>
                              ) : inv.goalName ? (
                                inv.goalName
                              ) : (
                                <span className='text-on-surface-variant'>
                                  Unlinked
                                </span>
                              )}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className='shrink-0'>
                        {linkedHere ? (
                          <span className='inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary'>
                            <Check className='h-3.5 w-3.5' aria-hidden />
                            Linked
                          </span>
                        ) : (
                          <Button
                            type='button'
                            size='sm'
                            variant={linkedElsewhere ? 'secondary' : 'primary'}
                            disabled={loading}
                            onClick={() => onLink(inv)}
                          >
                            <Link2 className='h-4 w-4' />
                            {linkedElsewhere ? 'Move here' : 'Link'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className='border-t border-outline-variant/50 px-6 py-4 '>
          <Button type='button' variant='secondary' onClick={onClose}>
            Done
          </Button>
        </div>
      </Card>
    </div>
  )
}
