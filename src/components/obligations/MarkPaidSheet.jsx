import { useState } from 'react'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import Input from '../ui/Input'
import Sheet from '../ui/Sheet'
import { suggestNextDueDate } from '../../utils/obligations'

/**
 * Obligations hold one due date and no repeat rule, so paying one means either
 * moving the date to the next payment or making it inactive.
 */
export default function MarkPaidSheet({
  obligation,
  amountText,
  onNextDate,
  onFinished,
  onClose,
  saving,
  error,
}) {
  const [nextDate, setNextDate] = useState(() => suggestNextDueDate(obligation))

  return (
    <Sheet title={`Mark ${obligation.name} paid`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onNextDate(nextDate)
        }}
        className='grid gap-4'
      >
        <p className='text-sm text-on-surface-variant'>
          {amountText} paid. When is the next payment due?
        </p>
        <Input
          label='Next due date'
          name='next-due-date'
          type='date'
          value={nextDate}
          onChange={(e) => setNextDate(e.target.value)}
          required
        />
        <p className='text-xs text-on-surface-variant'>
          This only updates the reminder. To record the money leaving your
          account, add it in Transactions.
        </p>
        <ErrorNote className=''>{error}</ErrorNote>
        <div className='flex flex-wrap gap-2'>
          <Button type='submit' disabled={saving} className='h-11'>
            {saving ? 'Saving…' : 'Mark paid'}
          </Button>
          <Button
            variant='secondary'
            disabled={saving}
            onClick={onFinished}
            className='h-11'
          >
            No more payments
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
