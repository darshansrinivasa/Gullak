import { AlertTriangle, Pencil, Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import { formatDate } from '../../utils/format'
import { useFormatCurrency } from '../../hooks/useFormatCurrency'
import {
  ALLOCATION_HEALTH_STATUS,
  getGoalAllocationHealthSummary,
} from '../../utils/allocationHealth'

function AllocationStatusBadge({ health }) {
  if (health.status === ALLOCATION_HEALTH_STATUS.HEALTHY) {
    return (
      <span className='inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary'>
        Healthy
      </span>
    )
  }

  return (
    <span className='inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning'>
      <AlertTriangle className='h-3 w-3 shrink-0' aria-hidden />
      Underfunded
    </span>
  )
}

export default function AllocatedFundsList({
  allocations = [],
  onEdit,
  onDelete,
}) {
  const { formatCurrency } = useFormatCurrency()

  if (!allocations.length) {
    return (
      <p className='rounded-lg border border-dashed border-outline-variant px-3 py-4 text-center text-sm text-on-surface-variant '>
        No allocated funds yet. Reserve a portion of a bank or cash account
        toward this goal.
      </p>
    )
  }

  const { allocations: enriched } = getGoalAllocationHealthSummary(allocations)
  const total = enriched.reduce(
    (sum, a) => sum + (Number(a.allocatedAmount) || 0),
    0,
  )

  return (
    <div>
      <ul className='space-y-3'>
        {enriched.map((alloc) => (
          <li
            key={alloc.id}
            className={`rounded-lg border px-3 py-3 ${
              alloc.health.isUnderfunded
                ? 'border-warning/30 bg-warning/10'
                : 'border-outline-variant/50 bg-background/40 '
            }`}
          >
            <div className='flex flex-wrap items-start justify-between gap-2'>
              <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <p className='truncate font-medium text-on-surface'>
                    {alloc.accountName}
                  </p>
                  <AllocationStatusBadge health={alloc.health} />
                </div>
                <p className='mt-0.5 text-xs text-on-surface-variant'>
                  Allocated {formatDate(alloc.createdAt)}
                  {alloc.notes ? (
                    <span className='ml-2 text-on-surface-variant'>
                      · {alloc.notes}
                    </span>
                  ) : null}
                </p>
              </div>
              <div className='flex shrink-0 items-center gap-2'>
                {onEdit ? (
                  <Button
                    type='button'
                    variant='secondary'
                    size='sm'
                    className='px-2'
                    onClick={() => onEdit(alloc)}
                    aria-label='Edit allocation'
                  >
                    <Pencil className='h-4 w-4' />
                  </Button>
                ) : null}
                {onDelete ? (
                  <Button
                    type='button'
                    variant='secondary'
                    size='sm'
                    className='px-2 text-error hover:text-error'
                    onClick={() => onDelete(alloc)}
                    aria-label='Delete allocation'
                  >
                    <Trash2 className='h-4 w-4' />
                  </Button>
                ) : null}
              </div>
            </div>

            <dl className='mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3'>
              <div>
                <dt className='text-xs text-on-surface-variant'>Allocated</dt>
                <dd className='font-semibold tabular-nums text-on-surface'>
                  {formatCurrency(alloc.allocatedAmount)}
                </dd>
              </div>
              <div>
                <dt className='text-xs text-on-surface-variant'>
                  Current balance
                </dt>
                <dd className='font-semibold tabular-nums text-on-surface'>
                  {formatCurrency(alloc.accountBalance ?? 0)}
                </dd>
              </div>
              {alloc.health.isUnderfunded ? (
                <div>
                  <dt className='text-xs text-on-surface-variant'>Shortfall</dt>
                  <dd className='font-semibold tabular-nums text-warning'>
                    {formatCurrency(alloc.health.shortfall)}
                  </dd>
                </div>
              ) : null}
            </dl>

            {alloc.health.isUnderfunded ? (
              <p
                className='mt-3 flex items-start gap-1.5 text-sm font-medium text-warning'
                role='alert'
              >
                <AlertTriangle
                  className='mt-0.5 h-4 w-4 shrink-0'
                  aria-hidden
                />
                <span>
                  Allocation exceeds current account balance by{' '}
                  {formatCurrency(alloc.health.shortfall)}
                </span>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <div className='mt-3 flex items-center justify-between border-t border-outline-variant/50 pt-3 text-sm '>
        <span className='font-medium text-on-surface-variant'>
          Total allocated
        </span>
        <span className='font-semibold tabular-nums text-on-surface'>
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  )
}
