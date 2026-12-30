import { Pencil, Trash2 } from 'lucide-react'
import { describeHolding } from '../../utils/holdingDisplay'
import Toggle from '../settings/Toggle'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import Facts from '../ui/Facts'
import Sheet from '../ui/Sheet'

export default function HoldingSheet({
  row,
  sectionKey,
  account,
  format,
  error,
  onClose,
  onToggleInclude,
  onEdit,
  onDelete,
}) {
  const holding = describeHolding(row, sectionKey, account, format)

  return (
    <Sheet title={holding.name} onClose={onClose}>
      <div className='space-y-5'>
        <div className='tabular-nums'>
          <p className='text-3xl font-extrabold tracking-tight'>
            {holding.value}
          </p>
          {holding.note ? (
            <p
              className={`mt-1 text-sm ${holding.tone ?? 'text-on-surface-variant'}`}
            >
              {holding.note}
            </p>
          ) : null}
        </div>
        <Facts rows={holding.facts} />
        <div className='flex items-center justify-between gap-4 rounded-lg bg-surface-container px-4 py-3'>
          <div>
            <p className='text-sm font-medium text-on-surface'>
              Count in net worth
            </p>
            <p className='text-xs text-on-surface-variant'>
              Turn off to leave this holding out of your totals.
            </p>
          </div>
          <Toggle
            id='holding-include-in-total'
            label='Count in net worth'
            checked={row.includeInTotal}
            onChange={onToggleInclude}
          />
        </div>
        <ErrorNote className=''>{error}</ErrorNote>
        <div className='grid gap-2 sm:grid-cols-2'>
          <Button variant='secondary' className='h-11' onClick={onEdit}>
            <Pencil className='h-4 w-4' aria-hidden />
            Edit investment
          </Button>
          <Button
            variant='ghost'
            className='h-11 text-error!'
            onClick={onDelete}
          >
            <Trash2 className='h-4 w-4' aria-hidden />
            Delete investment
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
