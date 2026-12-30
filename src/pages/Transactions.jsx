import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import dayjs from 'dayjs'
import { Download, Plus } from 'lucide-react'
import Header from '../components/layout/Header'
import TransactionControls from '../components/transactions/TransactionControls'
import TransactionForm from '../components/transactions/TransactionForm'
import TransactionList from '../components/transactions/TransactionList'
import TransactionSummary from '../components/transactions/TransactionSummary'
import { defaultMovementAccounts } from '../components/transactions/form/formUtils'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Sheet from '../components/ui/Sheet'
import { CardEmpty } from '../components/dashboard/DashboardCard'
import { useAccounts } from '../context/AccountContext'
import { useSettings } from '../context/SettingsContext.jsx'
import { useTransactions } from '../context/TransactionContext'
import { IMPLEMENTED_TRANSACTION_TYPES } from '../data/transactionTypes'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { usePersistentState } from '../hooks/usePersistentState'
import {
  isAccountMovementType,
  isInvestmentTransactionType,
} from '../utils/accountMovement'
import { compareWithLastMonth } from '../utils/dashboardSummary'
import {
  getIncomeExpenseAccounts,
  putDefaultAccountFirst,
} from '../utils/transactionAccountSelection'
import { computeRunningBalanceById } from '../utils/transactionBalance'
import { buildTransactionsCsv, downloadCsv } from '../utils/transactionCsv'
import {
  filterTransactions,
  getPresentTransactionTypes,
} from '../utils/transactionFilters'
import { getAccountIdsForTransaction } from '../utils/transactionGrouping'
import {
  filterTransactionsByPeriod,
  formatPeriodLabel,
  getDefaultTransactionPeriod,
} from '../utils/transactionPeriod'

const PAGE_SIZE = 50

/** Starting values for a new transaction of the given type. */
function buildPrefill(type, accounts) {
  const form = { type, groupId: '', categoryId: '' }
  if (isAccountMovementType(type)) {
    const pair = defaultMovementAccounts(type, accounts)
    form.sourceAccountId = pair.sourceId
    form.destinationAccountId = pair.destinationId
  } else {
    form.accountId = getIncomeExpenseAccounts(accounts)[0]?.id ?? ''
  }
  return { id: `new-${type}`, form }
}

/** Compare a month in progress with the same days of the month before; a past month in full. */
function getComparisonDay(period) {
  const month = dayjs(new Date(period.year, period.month - 1, 1))
  const now = dayjs()
  return month.isSame(now, 'month') ? now : month.endOf('month')
}

export default function Transactions() {
  const { transactions, addTransaction, updateTransaction, deleteTransaction } =
    useTransactions()
  const { accounts, operationalAccounts } = useAccounts()
  const { preferences, loading: settingsLoading } = useSettings()
  const defaultAccountId = preferences?.defaultAccountId
  const { formatCurrency, formatCurrencyShort } = useFormatCurrency()
  const [searchParams, setSearchParams] = useSearchParams()

  // The open form: { transaction } when editing, { prefill } when adding.
  const [dialog, setDialog] = useState(null)
  const [writeError, setWriteError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const [period, setPeriod] = usePersistentState(
    'transactions:period',
    getDefaultTransactionPeriod,
  )
  const [typeFilter, setTypeFilter] = usePersistentState(
    'transactions:typeFilter',
    '',
  )
  const [search, setSearch] = useState('')
  const [accountFilterId, setAccountFilterId] = useState(
    () => searchParams.get('account') ?? '',
  )

  const periodLabel = formatPeriodLabel(period)
  const isFiltered = Boolean(typeFilter || search.trim() || accountFilterId)

  const accountNameById = useMemo(
    () => Object.fromEntries(accounts.map((a) => [a.id, a.accountName])),
    [accounts],
  )

  const visible = useMemo(() => {
    const inPeriod = filterTransactionsByPeriod(transactions, period).filter(
      (t) =>
        !accountFilterId ||
        getAccountIdsForTransaction(t).includes(accountFilterId),
    )
    return filterTransactions(
      inPeriod,
      { type: typeFilter, query: search },
      accountNameById,
    )
  }, [transactions, period, accountFilterId, typeFilter, search, accountNameById])

  // "Show more" resets whenever the filters change.
  const listKey = `${JSON.stringify(period)}|${typeFilter}|${search}|${accountFilterId}`
  const [shown, setShown] = useState({ key: '', count: PAGE_SIZE })
  const shownCount = shown.key === listKey ? shown.count : PAGE_SIZE

  const types = useMemo(() => {
    const present = getPresentTransactionTypes(transactions)
    // Keep a saved filter selectable even when nothing uses it any more.
    return typeFilter && !present.includes(typeFilter)
      ? [...present, typeFilter]
      : present
  }, [transactions, typeFilter])

  // Worked out from the account's full history, so filters don't change it.
  const balanceById = useMemo(() => {
    const account = operationalAccounts.find((a) => a.id === accountFilterId)
    if (!account) return null
    return computeRunningBalanceById(
      account,
      transactions.filter((t) =>
        getAccountIdsForTransaction(t).includes(account.id),
      ),
    )
  }, [transactions, operationalAccounts, accountFilterId])

  const sumOf = (type) =>
    visible.reduce((sum, t) => (t.type === type ? sum + t.amount : sum), 0)

  const comparisonDay =
    period.preset === 'month' && !isFiltered ? getComparisonDay(period) : null
  const compare = (type) =>
    comparisonDay
      ? compareWithLastMonth(transactions, type, comparisonDay)
      : null

  const openNew = useCallback(
    (type) => {
      setWriteError('')
      setDialog({
        prefill: buildPrefill(
          type,
          putDefaultAccountFirst(accounts, defaultAccountId),
        ),
      })
    },
    [accounts, defaultAccountId],
  )

  // Links from other pages: ?account= (seeds the filter above), ?q= searches all
  // time, ?new=<type> opens the form. Each is removed once used, so a refresh
  // doesn't repeat it.
  const query = searchParams.get('q')
  const newType = searchParams.get('new')
  const accountsReady = accounts.length > 0 && !settingsLoading
  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    next.delete('account')

    if (query) {
      setSearch(query)
      setTypeFilter('')
      setAccountFilterId('')
      setPeriod({ preset: 'all' })
      next.delete('q')
    }

    if (newType && accountsReady) {
      if (IMPLEMENTED_TRANSACTION_TYPES.some((t) => t.value === newType)) {
        openNew(newType)
      }
      next.delete('new')
    }

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true })
    }
  }, [
    searchParams,
    setSearchParams,
    query,
    newType,
    accountsReady,
    openNew,
    setTypeFilter,
    setPeriod,
  ])

  const closeDialog = () => {
    setDialog(null)
    setWriteError('')
  }

  /** Returns false when saving failed, so the form keeps what was typed. */
  const handleSubmit = async (data) => {
    setWriteError('')
    try {
      if (dialog.transaction) {
        await updateTransaction(dialog.transaction.id, data)
      } else {
        await addTransaction(data)
      }
      closeDialog()
      return true
    } catch (err) {
      setWriteError(
        err instanceof Error ? err.message : 'Could not save transaction',
      )
      return false
    }
  }

  const handleConfirmDelete = async () => {
    setDeleteError('')
    try {
      await deleteTransaction(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Could not delete transaction',
      )
    }
  }

  const handleExport = () => {
    const slug = periodLabel.replace(/\s+/g, '-').toLowerCase()
    downloadCsv(
      `transactions-${slug}.csv`,
      buildTransactionsCsv(visible, accountNameById),
    )
  }

  const clearFilters = () => {
    setTypeFilter('')
    setSearch('')
    setAccountFilterId('')
  }

  const isInvestmentDelete =
    deleteTarget && isInvestmentTransactionType(deleteTarget.type)
  const count = `${visible.length} transaction${visible.length === 1 ? '' : 's'}`

  return (
    <>
      <Header
        title='Transactions'
        description={`${periodLabel} · ${count}`}
        action={
          <div className='flex gap-2'>
            <Button
              variant='secondary'
              onClick={handleExport}
              disabled={visible.length === 0}
              title='Export CSV'
              className='h-10 max-md:h-11'
            >
              <Download className='h-4 w-4' aria-hidden />
              <span className='max-sm:sr-only'>Export</span>
            </Button>
            <Button
              onClick={() => openNew('expense')}
              className='h-10 max-md:h-11'
            >
              <Plus className='h-4 w-4' aria-hidden />
              <span>
                Add<span className='max-sm:sr-only'> transaction</span>
              </span>
            </Button>
          </div>
        }
      />

      <TransactionSummary
        income={sumOf('income')}
        expense={sumOf('expense')}
        incomeChange={compare('income')}
        expenseChange={compare('expense')}
        comparedWith={comparisonDay?.subtract(1, 'month').format('MMM')}
        fallbackDetail={isFiltered ? 'Matching your filters' : periodLabel}
        format={formatCurrencyShort}
      />

      <TransactionControls
        period={period}
        onPeriodChange={setPeriod}
        search={search}
        onSearchChange={setSearch}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        types={types}
        accounts={operationalAccounts}
        accountFilter={accountFilterId}
        onAccountFilterChange={setAccountFilterId}
      />

      {visible.length > 0 ? (
        <>
          <TransactionList
            transactions={visible.slice(0, shownCount)}
            accountNameById={accountNameById}
            viewAccountId={accountFilterId}
            balanceById={balanceById}
            showMonths={period.preset !== 'month'}
            format={formatCurrencyShort}
            onSelect={(transaction) => {
              setWriteError('')
              setDialog({ transaction })
            }}
          />
          {visible.length > shownCount ? (
            <div className='mt-4 text-center'>
              <Button
                variant='secondary'
                onClick={() =>
                  setShown({ key: listKey, count: shownCount + PAGE_SIZE })
                }
              >
                Show more ({visible.length - shownCount} left)
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <div className='kl-card'>
          {operationalAccounts.length === 0 ? (
            <CardEmpty to='/accounts' action='Add account'>
              Add a bank, cash or card account first, then record transactions.
            </CardEmpty>
          ) : (
            <>
              <CardEmpty>
                {isFiltered
                  ? `Nothing matches your filters in ${periodLabel}.`
                  : `No transactions in ${periodLabel}.`}
              </CardEmpty>
              <div className='pb-6 text-center'>
                {isFiltered ? (
                  <Button variant='secondary' onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button
                    variant='secondary'
                    onClick={() => openNew('expense')}
                  >
                    Add transaction
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {dialog ? (
        <Sheet
          key={dialog.transaction?.id ?? 'new'}
          title={dialog.transaction ? 'Edit transaction' : 'Add transaction'}
          onClose={closeDialog}
        >
          <TransactionForm
            onSubmit={handleSubmit}
            editing={dialog.transaction ?? null}
            prefill={dialog.prefill}
            error={writeError}
            onCancel={closeDialog}
            onDelete={
              dialog.transaction
                ? () => {
                    setDeleteError('')
                    setDeleteTarget(dialog.transaction)
                    closeDialog()
                  }
                : undefined
            }
          />
        </Sheet>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant='destructive'
        confirmVariant='destructive'
        title={
          isInvestmentDelete
            ? 'Delete investment transaction?'
            : 'Delete transaction?'
        }
        message={
          isInvestmentDelete
            ? 'This will also remove the linked investment, restore balances, and update related goal progress.'
            : 'This transaction will be permanently removed. Account balances will be updated.'
        }
        detail={
          isInvestmentDelete
            ? `${deleteTarget.investmentName ?? 'Linked holding'} · ${formatCurrency(deleteTarget.amount)} will be reversed on your source account.`
            : undefined
        }
        cancelLabel='Cancel'
        confirmLabel={
          isInvestmentDelete
            ? 'Delete investment transaction'
            : 'Delete transaction'
        }
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}
