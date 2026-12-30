import { useState } from 'react'
import dayjs from 'dayjs'
import { Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import Input from '../ui/Input'
import RichTextEditor from '../ui/RichTextEditor'
import Select from '../ui/Select'
import Sheet from '../ui/Sheet'
import { OBLIGATION_TYPES } from '../../utils/obligations'
import { sanitizeRichTextHtml } from '../../utils/richText'

/** Add an obligation, or edit an existing one. */
export default function ObligationSheet({
  initial,
  onSubmit,
  onDelete,
  onClose,
  saving,
  submitError,
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [amount, setAmount] = useState(
    initial?.amount != null ? String(initial.amount) : '',
  )
  const [dueDate, setDueDate] = useState(
    () => initial?.dueDate ?? dayjs().format('YYYY-MM-DD'),
  )
  const [frequency, setFrequency] = useState(initial?.frequency ?? 'rent')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    const value = Number(amount)
    if (!trimmed) {
      setError('Name is required')
      return
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError('Amount must be a positive number')
      return
    }
    setError('')
    onSubmit({
      name: trimmed,
      amount: value,
      dueDate,
      frequency,
      notes: sanitizeRichTextHtml(notes),
      isActive,
    })
  }

  return (
    <Sheet
      title={initial ? 'Edit obligation' : 'Add obligation'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className='grid gap-4 sm:grid-cols-2'>
        <Input
          label='Name'
          name='obligation-name'
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder='e.g. Home rent, Car insurance'
          required
        />
        <Input
          label='Amount'
          name='obligation-amount'
          type='number'
          inputMode='decimal'
          min='0'
          step='0.01'
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder='e.g. 25000'
          required
        />
        <Select
          label='Type'
          name='obligation-type'
          value={frequency}
          onChange={(e) => setFrequency(e.target.value)}
        >
          {OBLIGATION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </Select>
        <Input
          label='Due date'
          name='obligation-due'
          type='date'
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          required
        />
        {initial ? (
          <Select
            label='Status'
            name='obligation-status'
            value={isActive ? 'active' : 'inactive'}
            onChange={(e) => setIsActive(e.target.value === 'active')}
            className='sm:col-span-2'
          >
            <option value='active'>Active</option>
            <option value='inactive'>Inactive (no reminders)</option>
          </Select>
        ) : null}
        <RichTextEditor
          label='Notes (optional)'
          value={notes}
          onChange={setNotes}
          placeholder='e.g. autopay, reference number'
          className='sm:col-span-2'
        />
        <ErrorNote className='sm:col-span-2'>{error || submitError}</ErrorNote>
        <div className='flex flex-wrap gap-2 sm:col-span-2'>
          <Button type='submit' disabled={saving} className='h-11'>
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Add obligation'}
          </Button>
          {initial ? (
            <Button
              variant='ghost'
              onClick={onDelete}
              disabled={saving}
              className='ml-auto h-11 text-error!'
            >
              <Trash2 className='h-4 w-4' aria-hidden />
              Delete
            </Button>
          ) : null}
        </div>
      </form>
    </Sheet>
  )
}
