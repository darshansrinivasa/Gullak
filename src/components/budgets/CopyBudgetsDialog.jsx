import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { CheckCircle2, Copy, X } from 'lucide-react'
import Button from '../ui/Button'
import Card from '../ui/Card'

function monthKey(month, year) {
  return `${year}-${month}`
}

function formatMonthLabel(month, year) {
  return dayjs()
    .year(year)
    .month(month - 1)
    .format('MMMM YYYY')
}

export default function CopyBudgetsDialog({
  open,
  targetMonth,
  targetYear,
  sourceMonths = [],
  hasExistingBudgets = false,
  copying = false,
  onCopy,
  onClose,
}) {
  const [step, setStep] = useState('select')
  const [selectedKey, setSelectedKey] = useState('')
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)

  const eligibleSources = useMemo(
    () =>
      sourceMonths.filter(
        (m) => !(m.month === targetMonth && m.year === targetYear),
      ),
    [sourceMonths, targetMonth, targetYear],
  )

  const previousMonth = useMemo(() => {
    const prev = dayjs()
      .year(targetYear)
      .month(targetMonth - 1)
      .subtract(1, 'month')
    const pm = prev.month() + 1
    const py = prev.year()
    return eligibleSources.find((m) => m.month === pm && m.year === py) ?? null
  }, [eligibleSources, targetMonth, targetYear])

  useEffect(() => {
    if (!open) return
    setStep('select')
    setSummary(null)
    setError(null)
    if (previousMonth) {
      setSelectedKey(monthKey(previousMonth.month, previousMonth.year))
    } else if (eligibleSources[0]) {
      setSelectedKey(
        monthKey(eligibleSources[0].month, eligibleSources[0].year),
      )
    } else {
      setSelectedKey('')
    }
  }, [open, previousMonth, eligibleSources])

  if (!open) return null

  const selected = eligibleSources.find(
    (m) => monthKey(m.month, m.year) === selectedKey,
  )

  const handleProceedFromSelect = () => {
    if (!selected) return
    setError(null)
    if (hasExistingBudgets) {
      setStep('conflict')
    } else {
      handleCopy('skip')
    }
  }

  const handleCopy = async (mode) => {
    if (!selected) return
    setError(null)
    try {
      const result = await onCopy({
        sourceMonth: selected.month,
        sourceYear: selected.year,
        mode,
      })
      setSummary(result)
      setStep('summary')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not copy budgets')
    }
  }

  const targetLabel = formatMonthLabel(targetMonth, targetYear)

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-4'
      role='dialog'
      aria-modal='true'
      aria-labelledby='copy-budgets-title'
    >
      <button
        type='button'
        className='absolute inset-0 bg-black/60 backdrop-blur-sm'
        onClick={onClose}
        aria-label='Close dialog'
      />

      <Card className='relative z-10 w-full max-w-md p-6 shadow-xl'>
        <button
          type='button'
          onClick={onClose}
          className='absolute right-4 top-4 rounded-lg p-2 text-on-surface-variant hover:bg-surface-low'
          aria-label='Close'
        >
          <X className='h-4 w-4' />
        </button>

        {step === 'select' && (
          <>
            <div className='flex gap-4 pr-6'>
              <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary'>
                <Copy className='h-5 w-5' aria-hidden />
              </div>
              <div className='min-w-0 flex-1'>
                <h2
                  id='copy-budgets-title'
                  className='text-lg font-semibold text-on-surface'
                >
                  Copy budgets
                </h2>
                <p className='mt-1 text-sm text-on-surface-variant'>
                  Copy budget definitions into {targetLabel}. Spending and
                  alerts are not copied.
                </p>
              </div>
            </div>

            {eligibleSources.length === 0 ? (
              <p className='mt-6 text-sm text-on-surface-variant'>
                No other months have budgets to copy from.
              </p>
            ) : (
              <fieldset className='mt-6'>
                <legend className='mb-2 text-sm font-medium text-on-surface'>
                  Copy budgets from:
                </legend>
                <div className='max-h-56 space-y-1 overflow-y-auto rounded-lg border border-outline-variant p-2 '>
                  {eligibleSources.map((m) => {
                    const key = monthKey(m.month, m.year)
                    const isPrev =
                      previousMonth &&
                      m.month === previousMonth.month &&
                      m.year === previousMonth.year
                    return (
                      <label
                        key={key}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                          selectedKey === key
                            ? 'bg-primary/10 text-primary'
                            : 'hover:bg-surface-low/60'
                        }`}
                      >
                        <input
                          type='radio'
                          name='copy-source-month'
                          value={key}
                          checked={selectedKey === key}
                          onChange={() => setSelectedKey(key)}
                          className='text-primary focus:ring-primary'
                        />
                        <span className='flex-1 font-medium'>
                          {formatMonthLabel(m.month, m.year)}
                          {isPrev ? (
                            <span className='ml-2 text-xs font-normal text-on-surface-variant'>
                              (previous month)
                            </span>
                          ) : null}
                        </span>
                        <span className='text-xs text-on-surface-variant'>
                          {m.count} {m.count === 1 ? 'budget' : 'budgets'}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            )}

            {error && <p className='mt-4 text-sm text-error'>{error}</p>}

            <div className='mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
              <Button type='button' variant='secondary' onClick={onClose}>
                Cancel
              </Button>
              <Button
                type='button'
                disabled={!selected || copying || eligibleSources.length === 0}
                onClick={handleProceedFromSelect}
              >
                {copying ? 'Copying…' : 'Copy budgets'}
              </Button>
            </div>
          </>
        )}

        {step === 'conflict' && selected && (
          <>
            <h2 className='pr-6 text-lg font-semibold text-on-surface'>
              Existing budgets found
            </h2>
            <p className='mt-2 text-sm text-on-surface-variant'>
              {targetLabel} already contains budgets. How should matching
              categories be handled when copying from{' '}
              {formatMonthLabel(selected.month, selected.year)}?
            </p>

            {error && <p className='mt-4 text-sm text-error'>{error}</p>}

            <div className='mt-6 flex flex-col gap-2'>
              <Button
                type='button'
                variant='secondary'
                disabled={copying}
                onClick={() => handleCopy('skip')}
              >
                {copying ? 'Copying…' : 'Skip existing categories'}
              </Button>
              <Button
                type='button'
                disabled={copying}
                onClick={() => handleCopy('replace')}
              >
                Replace existing budgets
              </Button>
              <Button
                type='button'
                variant='ghost'
                onClick={onClose}
                disabled={copying}
              >
                Cancel
              </Button>
            </div>
          </>
        )}

        {step === 'summary' && summary && (
          <>
            <div className='flex gap-4 pr-6'>
              <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary'>
                <CheckCircle2 className='h-5 w-5' aria-hidden />
              </div>
              <div className='min-w-0 flex-1'>
                <h2 className='text-lg font-semibold text-on-surface'>
                  Copy complete
                </h2>
                <ul className='mt-3 space-y-1 text-sm text-on-surface'>
                  <li>
                    <span className='font-semibold tabular-nums'>
                      {summary.copied}
                    </span>{' '}
                    budgets copied
                  </li>
                  <li>
                    <span className='font-semibold tabular-nums'>
                      {summary.skipped}
                    </span>{' '}
                    existing budgets skipped
                  </li>
                  <li>
                    <span className='font-semibold tabular-nums'>
                      {summary.errors}
                    </span>{' '}
                    errors
                  </li>
                </ul>
              </div>
            </div>

            <div className='mt-6 flex justify-end'>
              <Button type='button' onClick={onClose}>
                Done
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
