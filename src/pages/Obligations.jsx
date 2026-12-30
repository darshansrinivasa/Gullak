import { useMemo, useState } from 'react'
import { CalendarClock, Download } from 'lucide-react'
import AddButton from '../components/layout/AddButton'
import Header from '../components/layout/Header'
import MarkPaidSheet from '../components/obligations/MarkPaidSheet'
import ObligationRow from '../components/obligations/ObligationRow'
import ObligationSheet from '../components/obligations/ObligationSheet'
import Button from '../components/ui/Button'
import CollapsibleCard from '../components/ui/CollapsibleCard'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyCard from '../components/ui/EmptyCard'
import SearchField from '../components/ui/SearchField'
import StatTiles from '../components/ui/StatTiles'
import { useObligations } from '../context/ObligationContext'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { usePersistentState } from '../hooks/usePersistentState'
import { exportObligationsCsv } from '../utils/obligationCsv'
import {
  OBLIGATION_SORT_OPTIONS,
  buildObligationBuckets,
} from '../utils/obligationFilters'
import {
  OBLIGATION_TYPES,
  daysUntilDue,
  groupUpcomingObligations,
  sumAmounts,
} from '../utils/obligations'

// Below this many, searching and sorting is just clutter.
const FILTERS_FROM = 6

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default function Obligations() {
  const {
    obligations,
    loading,
    createObligation,
    updateObligation,
    deleteObligation,
  } = useObligations()
  const { formatCurrencyShort: format, formatCurrencyBrief: brief } =
    useFormatCurrency()

  const [search, setSearch] = useState('')
  const [sort, setSort] = usePersistentState('obligations:sort', 'due_date')
  const [typeFilter, setTypeFilter] = usePersistentState(
    'obligations:typeFilter',
    '',
  )

  // One dialog at a time: { kind: 'add' | 'edit' | 'paid' | 'delete', id }
  const [dialog, setDialog] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const selected = obligations.find((o) => o.id === dialog?.id) ?? null

  const buckets = useMemo(
    () => buildObligationBuckets(obligations, { query: search, typeFilter, sort }),
    [obligations, search, typeFilter, sort],
  )
  // The headline numbers always cover everything, whatever the search shows.
  const all = useMemo(() => groupUpcomingObligations(obligations), [obligations])
  const overdue = all.next7.filter((o) => daysUntilDue(o) < 0)

  const filtering = Boolean(search.trim() || typeFilter)
  const clearFilters = () => {
    setSearch('')
    setTypeFilter('')
  }

  const open = (kind, id = null) => {
    setError('')
    setDialog({ kind, id })
  }
  const close = () => setDialog(null)

  const run = async (action, fallback) => {
    setSaving(true)
    setError('')
    try {
      await action()
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback)
    } finally {
      setSaving(false)
    }
  }

  const save = (payload) =>
    run(
      () =>
        dialog.kind === 'edit'
          ? updateObligation(selected.id, payload)
          : createObligation(payload),
      'Could not save obligation',
    )

  const groups = [
    { title: 'Due within 7 days', items: buckets.next7 },
    { title: 'Due in 8 to 30 days', items: buckets.next30 },
    { title: 'Later', items: buckets.future },
  ].filter((g) => g.items.length > 0)

  const renderRows = (items) => (
    <ul>
      {items.map((o) => (
        <ObligationRow
          key={o.id}
          obligation={o}
          format={format}
          onEdit={() => open('edit', o.id)}
          onPaid={() => open('paid', o.id)}
        />
      ))}
    </ul>
  )

  const stat = (label, shortLabel, items, detail, tone) => {
    const total = sumAmounts(items)
    return {
      label,
      shortLabel,
      value: format(total),
      shortValue: total >= 1e5 ? brief(total) : format(total),
      detail: detail ?? (items.length ? plural(items.length, 'payment') : 'Nothing due'),
      tone,
    }
  }

  return (
    <>
      <Header
        title='Obligations'
        description='Recurring bills and scheduled payments'
        action={
          <div className='flex gap-2'>
            {obligations.length > 0 ? (
              <Button
                variant='secondary'
                aria-label='Export CSV'
                title='Export CSV'
                onClick={() =>
                  exportObligationsCsv(buckets.filtered, 'obligations.csv')
                }
                className='h-10 w-10 px-0! max-md:h-11 max-md:w-11'
              >
                <Download className='h-4 w-4' aria-hidden />
              </Button>
            ) : null}
            <AddButton what='obligation' onClick={() => open('add')} />
          </div>
        }
      />

      {obligations.length === 0 ? (
        loading ? (
          <p className='text-sm text-on-surface-variant'>Loading obligations…</p>
        ) : (
          <EmptyCard
            icon={CalendarClock}
            title='No obligations yet'
            text='Add rent, insurance, EMIs or other bills to see what is due and when.'
          >
            <Button onClick={() => open('add')}>Add obligation</Button>
          </EmptyCard>
        )
      ) : (
        <>
          <StatTiles
            label='Amounts due'
            items={[
              stat(
                'Due within 7 days',
                'In 7 days',
                all.next7,
                overdue.length
                  ? `Includes ${format(sumAmounts(overdue))} overdue`
                  : null,
                overdue.length
                  ? 'text-error'
                  : all.next7.length
                    ? 'text-warning'
                    : undefined,
              ),
              stat('Due in 8 to 30 days', '8–30 days', all.next30),
              stat('Later', 'Later', all.future),
            ]}
          />

          {obligations.length >= FILTERS_FROM || filtering ? (
            <div className='mb-4 grid grid-cols-2 gap-2 md:mb-6 md:flex'>
              <SearchField
                label='Search obligations'
                value={search}
                onChange={setSearch}
                className='max-md:col-span-2 md:w-64'
              />
              <select
                aria-label='Type'
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className='kl-control min-w-0 px-3 md:ml-auto'
              >
                <option value=''>All types</option>
                {OBLIGATION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                aria-label='Sort'
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className='kl-control min-w-0 px-3'
              >
                {OBLIGATION_SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className='space-y-4 md:space-y-6'>
            {groups.map((group) => (
              <section
                key={group.title}
                aria-label={group.title}
                className='kl-card sm:p-6'
              >
                <header className='mb-1 flex items-baseline justify-between gap-3'>
                  <h2 className='text-[17px] font-bold tracking-tight text-on-surface'>
                    {group.title}
                  </h2>
                  <p className='text-xs text-on-surface-variant'>
                    {plural(group.items.length, 'item')}
                  </p>
                </header>
                {renderRows(group.items)}
              </section>
            ))}

            {buckets.filtered.length === 0 ? (
              <EmptyCard title='No obligations match your search'>
                <Button variant='secondary' onClick={clearFilters}>
                  Clear search
                </Button>
              </EmptyCard>
            ) : null}

            {buckets.inactive.length > 0 ? (
              <CollapsibleCard title={`Inactive (${buckets.inactive.length})`}>
                {renderRows(buckets.inactive)}
              </CollapsibleCard>
            ) : null}
          </div>
        </>
      )}

      {dialog?.kind === 'add' || (dialog?.kind === 'edit' && selected) ? (
        <ObligationSheet
          initial={dialog.kind === 'edit' ? selected : null}
          onSubmit={save}
          onDelete={() => open('delete', selected.id)}
          onClose={close}
          saving={saving}
          submitError={error}
        />
      ) : null}

      {dialog?.kind === 'paid' && selected ? (
        <MarkPaidSheet
          obligation={selected}
          amountText={format(selected.amount)}
          saving={saving}
          error={error}
          onClose={close}
          onNextDate={(dueDate) =>
            run(
              () => updateObligation(selected.id, { dueDate }),
              'Could not update obligation',
            )
          }
          onFinished={() =>
            run(
              () => updateObligation(selected.id, { isActive: false }),
              'Could not update obligation',
            )
          }
        />
      ) : null}

      <ConfirmDialog
        open={dialog?.kind === 'delete' && Boolean(selected)}
        variant='danger'
        confirmVariant='destructive'
        title='Delete obligation?'
        message={`Delete "${selected?.name}"? This cannot be undone.`}
        confirmLabel='Delete'
        error={error}
        onConfirm={() =>
          run(() => deleteObligation(selected.id), 'Could not delete obligation')
        }
        onCancel={() => open('edit', selected.id)}
      />
    </>
  )
}
