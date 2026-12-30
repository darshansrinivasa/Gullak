import { useState } from 'react'
import { X } from 'lucide-react'
import Card from '../ui/Card'
import Input from '../ui/Input'
import Button from '../ui/Button'
import { SUGGESTED_GOAL_NAMES } from '../../data/goalTemplates'
import RichTextEditor from '../ui/RichTextEditor'
import { sanitizeRichTextHtml } from '../../utils/richText'

export default function GoalFormModal({
  initial = null,
  onClose,
  onSubmit,
  loading = false,
  submitError = '',
}) {
  const [name, setName] = useState(() => initial?.name?.trim() ?? '')
  const [targetAmount, setTargetAmount] = useState(() =>
    initial != null ? String(initial.targetAmount ?? '') : '',
  )
  const [targetDate, setTargetDate] = useState(() => initial?.targetDate ?? '')
  const [notes, setNotes] = useState(() => initial?.notes ?? '')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Name is required')
      return
    }
    const amt = Number(targetAmount)
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a positive target amount')
      return
    }
    onSubmit({
      name: trimmed,
      targetAmount: amt,
      targetDate: targetDate.trim() || null,
      notes: sanitizeRichTextHtml(notes),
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
            {initial ? 'Edit goal' : 'New financial goal'}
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
          <div>
            <p className='mb-2 text-xs font-medium uppercase tracking-wide text-on-surface-variant'>
              Quick ideas
            </p>
            <div className='flex flex-wrap gap-2'>
              {SUGGESTED_GOAL_NAMES.map((s) => (
                <button
                  key={s}
                  type='button'
                  onClick={() => setName(s)}
                  className='rounded-full border border-secondary/20 bg-secondary/10 px-3 py-1 text-xs font-medium text-secondary transition hover:bg-secondary/20'
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <Input
            label='Goal name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='e.g. Car Purchase'
            required
          />
          <Input
            label='Target amount (₹)'
            type='number'
            min='1'
            step='0.01'
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
          <Input
            label='Target date (optional)'
            type='date'
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />

          <RichTextEditor
            label='Notes (optional)'
            value={notes}
            onChange={setNotes}
            placeholder='Links, reminders, or extra context…'
          />

          <p className='rounded-lg bg-background px-3 py-2 text-xs text-on-surface-variant '>
            Progress updates automatically from linked investments and allocated
            account funds. Nothing is stored manually.
          </p>

          {error || submitError ? (
            <p className='text-sm text-error' role='alert'>
              {error || submitError}
            </p>
          ) : null}

          <div className='flex gap-2 pt-2'>
            <Button type='submit' disabled={loading}>
              {initial ? 'Save changes' : 'Create goal'}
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
