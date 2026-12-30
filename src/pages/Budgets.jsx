import { useCallback, useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { Copy, PieChart } from 'lucide-react'
import BudgetCard from '../components/budgets/BudgetCard'
import BudgetHero, { MonthStepper } from '../components/budgets/BudgetHero'
import BudgetSheet from '../components/budgets/BudgetSheet'
import CopyBudgetsDialog from '../components/budgets/CopyBudgetsDialog'
import AddButton from '../components/layout/AddButton'
import Header from '../components/layout/Header'
import Button from '../components/ui/Button'
import CollapsibleCard from '../components/ui/CollapsibleCard'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyCard from '../components/ui/EmptyCard'
import ErrorNote from '../components/ui/ErrorNote'
import { useCategories } from '../context/CategoryContext'
import { useCurrentUser } from '../context/CurrentUserContext'
import { useDataRefresh } from '../context/DataRefreshContext'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { usePersistentState } from '../hooks/usePersistentState'
import {
  copyBudgets,
  deleteBudget,
  fetchBudgetDashboard,
  listBudgetMonths,
  upsertBudget,
} from '../services/budgetApi'
import { BUDGET_SORT_OPTIONS, sortBudgetRows } from '../utils/budgetView'

export default function Budgets() {
  const { currentUser } = useCurrentUser()
  const { formatCurrencyShort: format } = useFormatCurrency()
  const { expenseCategories, expenseGroups, refreshCategories } =
    useCategories()
  const { notifyDataChanged } = useDataRefresh()
  const userId = currentUser?.id

  const [cursor, setCursor] = useState(() => dayjs().startOf('month'))
  const month = cursor.month() + 1
  const year = cursor.year()

  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sourceMonths, setSourceMonths] = useState([])
  const [copying, setCopying] = useState(false)
  const [copySummary, setCopySummary] = useState(null)
  const [sort, setSort] = usePersistentState('budgets:sort', '')

  // One dialog at a time: { kind: 'add' | 'edit' | 'remove' | 'copy', id }
  const [dialog, setDialog] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')
    try {
      const [data, months] = await Promise.all([
        fetchBudgetDashboard(userId, month, year),
        listBudgetMonths(userId).catch(() => []),
      ])
      setDashboard(data)
      setSourceMonths(months ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load budgets')
      setDashboard(null)
    } finally {
      setLoading(false)
    }
  }, [userId, month, year])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load when the month or user changes
    load()
  }, [load])

  const rows = useMemo(
    () => sortBudgetRows(dashboard?.rows ?? [], sort),
    [dashboard, sort],
  )
  const unbudgeted = dashboard?.unbudgeted ?? { total: 0, rows: [] }
  const selected = rows.find((r) => r.budgetId === dialog?.id) ?? null

  const lastMonth = cursor.subtract(1, 'month')
  const lastMonthSource = sourceMonths.find(
    (m) => m.month === lastMonth.month() + 1 && m.year === lastMonth.year(),
  )
  const canCopy = sourceMonths.some((m) => m.month !== month || m.year !== year)

  const changeMonth = (next) => {
    setCopySummary(null)
    setCursor(next)
  }

  const open = (kind, id = null) => {
    setFormError('')
    setDialog({ kind, id })
  }
  const close = () => setDialog(null)

  const run = async (action, fallback) => {
    setSaving(true)
    setFormError('')
    try {
      await action()
      close()
      await load()
      notifyDataChanged()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : fallback)
    } finally {
      setSaving(false)
    }
  }

  const save = (payload) =>
    run(async () => {
      await upsertBudget({ userId, month, year, ...payload })
      await refreshCategories()
    }, 'Could not save budget')

  const copy = async ({ sourceMonth, sourceYear, mode }) => {
    setCopying(true)
    setError('')
    try {
      const result = await copyBudgets({
        userId,
        sourceMonth,
        sourceYear,
        targetMonth: month,
        targetYear: year,
        mode,
      })
      setCopySummary(result)
      await load()
      notifyDataChanged()
      return result
    } finally {
      setCopying(false)
    }
  }

  // With nothing to overwrite there is nothing to ask. Otherwise the dialog
  // offers the choice between keeping and replacing existing budgets.
  const startCopy = async () => {
    setCopySummary(null)
    if (!lastMonthSource || rows.length > 0) {
      open('copy')
      return
    }
    try {
      await copy({
        sourceMonth: lastMonthSource.month,
        sourceYear: lastMonthSource.year,
        mode: 'skip',
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not copy budgets')
    }
  }

  const copyButton = (className) => (
    <Button
      variant='secondary'
      onClick={startCopy}
      disabled={!canCopy || copying || loading}
      className={className}
    >
      <Copy className='h-4 w-4' aria-hidden />
      {copying
        ? 'Copying…'
        : lastMonthSource || !canCopy
          ? 'Copy last month'
          : 'Copy a month'}
    </Button>
  )

  return (
    <>
      <Header
        title='Budgets'
        description={cursor.format('MMMM YYYY')}
        action={
          <div className='flex gap-2'>
            {copyButton('h-10 max-md:hidden')}
            <AddButton what='budget' onClick={() => open('add')} />
          </div>
        }
      />

      <ErrorNote>{error}</ErrorNote>

      {copySummary && dialog?.kind !== 'copy' ? (
        <p
          role='status'
          className='mb-4 rounded-lg border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-primary'
        >
          {copySummary.copied} budget{copySummary.copied === 1 ? '' : 's'} copied
          {copySummary.skipped ? `, ${copySummary.skipped} already set` : ''}
          {copySummary.errors ? `, ${copySummary.errors} failed` : ''}.
        </p>
      ) : null}

      <BudgetHero
        month={cursor}
        onMonthChange={changeMonth}
        summary={dashboard?.summary}
        format={format}
      />

      <div className='mb-4 grid grid-cols-2 gap-2 md:hidden'>
        <MonthStepper
          month={cursor}
          onChange={changeMonth}
          className='border-outline-variant bg-surface-container-lowest'
        />
        {copyButton('h-11 px-2!')}
      </div>

      {loading && !dashboard ? (
        <p className='text-sm text-on-surface-variant'>Loading budgets…</p>
      ) : (
        <div
          aria-busy={loading}
          className={`space-y-4 transition-opacity md:space-y-6 ${loading ? 'opacity-60' : ''}`}
        >
          {rows.length === 0 ? (
            error ? null : (
              <EmptyCard
                icon={PieChart}
                title={`No budgets for ${cursor.format('MMMM YYYY')}`}
                text='Set a monthly limit for a category to see how your spending compares.'
              >
                <Button onClick={() => open('add')}>Add budget</Button>
              </EmptyCard>
            )
          ) : (
            <section aria-label='Category budgets'>
              {rows.length > 4 ? (
                <label className='mb-3 flex items-center justify-end gap-2 text-[13px] text-on-surface-variant'>
                  Sort
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className='kl-control px-3'
                  >
                    {BUDGET_SORT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <div className='grid gap-3 lg:grid-cols-2 lg:gap-4 xl:gap-6'>
                {rows.map((row) => (
                  <BudgetCard
                    key={row.budgetId}
                    row={row}
                    format={format}
                    onSelect={() => open('edit', row.budgetId)}
                  />
                ))}
              </div>
            </section>
          )}

          {unbudgeted.total > 0 ? (
            <CollapsibleCard
              title='Spending without a budget'
              aside={
                <span className='text-sm font-semibold tabular-nums text-on-surface'>
                  {format(unbudgeted.total)}
                </span>
              }
            >
              <ul>
                {unbudgeted.rows.map((u) => (
                  <li
                    key={u.categoryId}
                    className='flex justify-between gap-3 border-b border-outline-variant py-2.5 text-sm last:border-0 last:pb-0'
                  >
                    <span className='text-on-surface'>{u.categoryName}</span>
                    <span className='tabular-nums text-on-surface-variant'>
                      {format(u.spent)}
                    </span>
                  </li>
                ))}
              </ul>
            </CollapsibleCard>
          ) : null}
        </div>
      )}

      {dialog?.kind === 'add' || (dialog?.kind === 'edit' && selected) ? (
        <BudgetSheet
          row={dialog.kind === 'edit' ? selected : null}
          monthLabel={cursor.format('MMMM YYYY')}
          categories={expenseCategories}
          groups={expenseGroups}
          budgetedIds={new Set(rows.map((r) => r.categoryId))}
          onSubmit={save}
          onRemove={() => open('remove', selected.budgetId)}
          onClose={close}
          saving={saving}
          error={formError}
        />
      ) : null}

      <CopyBudgetsDialog
        open={dialog?.kind === 'copy'}
        targetMonth={month}
        targetYear={year}
        sourceMonths={sourceMonths}
        hasExistingBudgets={rows.length > 0}
        copying={copying}
        onCopy={copy}
        onClose={close}
      />

      <ConfirmDialog
        open={dialog?.kind === 'remove' && Boolean(selected)}
        variant='destructive'
        confirmVariant='destructive'
        title='Remove budget?'
        message={`Remove the ${cursor.format('MMMM YYYY')} budget for "${selected?.categoryName}"? This won't affect any transactions.`}
        confirmLabel='Remove budget'
        error={formError}
        onConfirm={() =>
          run(
            () => deleteBudget(selected.budgetId, userId),
            'Could not remove budget',
          )
        }
        onCancel={() => open('edit', selected.budgetId)}
      />
    </>
  )
}
