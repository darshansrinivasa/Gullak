import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Toggle from '../settings/Toggle'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Sheet from '../ui/Sheet'

/** Add a budget for a category, or change an existing one. */
export default function BudgetSheet({
  row,
  monthLabel,
  categories,
  groups,
  budgetedIds,
  onSubmit,
  onRemove,
  onClose,
  saving,
  error,
}) {
  const [categoryId, setCategoryId] = useState(row?.categoryId ?? '')
  const [limit, setLimit] = useState(row ? String(row.budgeted) : '')
  const [warnOn, setWarnOn] = useState(row ? row.thresholdEnabled !== false : true)
  const [warnAt, setWarnAt] = useState(String(row?.warningThreshold ?? 80))

  const groupIds = new Set(groups.map((g) => g.id))
  const sections = [
    ...groups.map((g) => ({
      name: g.name,
      items: categories.filter((c) => c.groupId === g.id),
    })),
    { name: 'Other', items: categories.filter((c) => !groupIds.has(c.groupId)) },
  ].filter((s) => s.items.length > 0)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      categoryId,
      monthlyLimit: Number(limit),
      warningThreshold: warnOn ? Number(warnAt) || 80 : 80,
      thresholdEnabled: warnOn,
    })
  }

  return (
    <Sheet
      title={row ? `${row.categoryName} budget` : 'Add budget'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className='grid gap-4'>
        {row ? null : (
          <Select
            label='Category'
            name='budget-category'
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value='' disabled>
              Select category
            </option>
            {sections.map((s) => (
              <optgroup key={s.name} label={s.name}>
                {s.items.map((c) => (
                  <option key={c.id} value={c.id} disabled={budgetedIds.has(c.id)}>
                    {c.name}
                    {budgetedIds.has(c.id) ? ' (has a budget)' : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        )}
        <Input
          label={`Limit for ${monthLabel}`}
          name='budget-limit'
          type='number'
          inputMode='decimal'
          min='0.01'
          step='0.01'
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          placeholder='e.g. 8000'
          required
        />
        <div className='flex items-center justify-between gap-4 rounded-lg bg-surface-container px-4 py-3'>
          <div>
            <p className='text-sm font-medium text-on-surface'>
              Warn me near the limit
            </p>
            <p className='text-xs text-on-surface-variant'>
              The budget turns amber once you reach this level.
            </p>
          </div>
          <Toggle
            id='budget-warning'
            label='Warn me near the limit'
            checked={warnOn}
            onChange={setWarnOn}
          />
        </div>
        {warnOn ? (
          <Input
            label='Warn at (% of the limit)'
            name='budget-warn-at'
            type='number'
            inputMode='numeric'
            min='1'
            max='100'
            value={warnAt}
            onChange={(e) => setWarnAt(e.target.value)}
          />
        ) : null}
        <ErrorNote className=''>{error}</ErrorNote>
        <div className='flex flex-wrap gap-2'>
          <Button type='submit' disabled={saving} className='h-11'>
            {saving ? 'Saving…' : row ? 'Save changes' : 'Add budget'}
          </Button>
          {row ? (
            <Button
              variant='ghost'
              onClick={onRemove}
              disabled={saving}
              className='ml-auto h-11 text-error!'
            >
              <Trash2 className='h-4 w-4' aria-hidden />
              Remove
            </Button>
          ) : null}
        </div>
      </form>
    </Sheet>
  )
}
