import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, LineChart } from 'lucide-react'
import AddButton from '../components/layout/AddButton'
import Header from '../components/layout/Header'
import Button from '../components/ui/Button'
import CollapsibleCard from '../components/ui/CollapsibleCard'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyCard from '../components/ui/EmptyCard'
import Facts from '../components/ui/Facts'
import SearchField from '../components/ui/SearchField'
import AllocationCard from '../components/investments/AllocationCard'
import HoldingSection from '../components/investments/HoldingSection'
import HoldingSheet from '../components/investments/HoldingSheet'
import InvestmentModal from '../components/investments/InvestmentModal'
import InvestmentSettlementModal from '../components/investments/InvestmentSettlementModal'
import MaturitiesCard from '../components/investments/MaturitiesCard'
import { useAccounts } from '../context/AccountContext'
import { useCurrentUser } from '../context/CurrentUserContext'
import {
  createAccount as createAccountApi,
  updateAccount as updateAccountApi,
  markInvestmentMatured,
  settleMaturedInvestment,
} from '../services/accountApi'
import { filterActiveHoldings } from '../data/investmentStatus'
import { filterActiveGoals } from '@shared/runtime/goalStatus.js'
import {
  classifyFdRdMaturities,
  resolveSettlementAmount,
} from '../utils/maturity'
import { useGoals } from '../context/GoalContext'
import { useTransactions } from '../context/TransactionContext'
import { useDataRefresh } from '../context/DataRefreshContext'
import { findLinkedTransactionForInvestment } from '../utils/investmentTransaction'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { usePersistentState } from '../hooks/usePersistentState'
import { groupInvestmentOverview } from '../utils/investmentHoldings'
import { getInvestmentAccountValue } from '../utils/investmentAccountValue'
import { scrollIntoViewSmooth } from '../utils/formScroll'
import {
  INVESTMENT_SECTIONS,
  OVERVIEW_SECTION_KEYS,
  filterInvestmentOverview,
  sectionKeyFromUrlParam,
} from '../utils/investmentFilters'
import { computeStocksGainLoss } from '../utils/investmentGain'
import { gainText } from '../utils/holdingDisplay'
import { buildInvestmentsCsv, downloadCsv } from '../utils/investmentCsv'

// Below this many, searching and filtering is just clutter.
const FILTERS_FROM = 7

const sectionId = (key) => `holdings-${key}`

export default function Investments() {
  const { formatCurrencyShort: format } = useFormatCurrency()
  const { currentUser } = useCurrentUser()
  const {
    investmentAccounts,
    liquidAccounts,
    loading,
    createAccount,
    updateAccount,
    deleteAccount,
    refreshAccounts,
  } = useAccounts()

  const { summaries: goalSummaries, refreshGoals } = useGoals()
  const activeGoals = useMemo(
    () => filterActiveGoals(goalSummaries),
    [goalSummaries],
  )
  const { transactions, refreshTransactions } = useTransactions()
  const { notifyDataChanged } = useDataRefresh()
  const [searchParams, setSearchParams] = useSearchParams()

  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [writeError, setWriteError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [maturityError, setMaturityError] = useState('')
  const [detailsId, setDetailsId] = useState(null)
  const pendingSectionScrollRef = useRef(null)
  const [maturityConfirmTarget, setMaturityConfirmTarget] = useState(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = usePersistentState(
    'investments:typeFilter',
    '',
  )
  const [settlementTarget, setSettlementTarget] = useState(null)
  const [settlementSaving, setSettlementSaving] = useState(false)

  const activeInvestmentAccounts = useMemo(
    () => filterActiveHoldings(investmentAccounts),
    [investmentAccounts],
  )

  const overview = useMemo(
    () => groupInvestmentOverview(activeInvestmentAccounts),
    [activeInvestmentAccounts],
  )
  const filteredOverview = useMemo(
    () => filterInvestmentOverview(overview, { query: search, typeFilter }),
    [overview, search, typeFilter],
  )

  const accountById = useMemo(
    () => new Map(investmentAccounts.map((a) => [a.id, a])),
    [investmentAccounts],
  )

  const valueOf = (rows) =>
    rows.reduce(
      (sum, row) => sum + getInvestmentAccountValue(accountById.get(row.id)),
      0,
    )
  const parts = OVERVIEW_SECTION_KEYS.map((key) => ({
    key,
    ...INVESTMENT_SECTIONS[key],
    amount: valueOf(overview[key]),
  }))
    .filter((p) => p.amount > 0)
    .sort((a, b) => b.amount - a.amount)
  const visibleKeys = OVERVIEW_SECTION_KEYS.filter(
    (key) => filteredOverview[key].length > 0,
  )

  const total = valueOf(activeInvestmentAccounts)
  const counted = valueOf(activeInvestmentAccounts.filter((a) => a.includeInTotal))
  const stocksGain = computeStocksGainLoss(overview.stocks)
  const maturities = useMemo(
    () => classifyFdRdMaturities(investmentAccounts),
    [investmentAccounts],
  )
  const hasMaturities =
    maturities.upcoming.length +
      maturities.eligible.length +
      maturities.matured.length >
    0

  const holdingCount = activeInvestmentAccounts.length
  const filtering = Boolean(search.trim() || typeFilter)

  useEffect(() => {
    const editId = searchParams.get('edit')
    if (!editId || loading) return

    const account = investmentAccounts.find((a) => a.id === editId)
    if (account) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- respond to URL param and open modal
      setEditing(account)
      setModalOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, investmentAccounts, loading, setSearchParams])

  useEffect(() => {
    const sectionParam = searchParams.get('section')
    const sectionKey = sectionKeyFromUrlParam(sectionParam)
    if (!sectionKey || loading) return

    pendingSectionScrollRef.current = sectionKey
    setSearchParams({}, { replace: true })
  }, [searchParams, loading, setSearchParams])

  useEffect(() => {
    const key = pendingSectionScrollRef.current
    const el = key ? document.getElementById(sectionId(key)) : null
    if (!el) return
    pendingSectionScrollRef.current = null
    scrollIntoViewSmooth(el)
  })

  const openCreate = () => {
    setEditing(null)
    setWriteError('')
    setModalOpen(true)
  }

  const openEdit = (account) => {
    setEditing(account)
    setWriteError('')
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditing(null)
    setWriteError('')
  }

  const syncCreateAccount = useCallback(
    async (payload) => {
      if (!currentUser?.id) return null
      return createAccountApi({ ...payload, userId: currentUser.id })
    },
    [currentUser],
  )

  const syncUpdateAccount = useCallback(async (accountId, updates) => {
    return updateAccountApi(accountId, updates)
  }, [])

  const handleSyncComplete = async () => {
    await Promise.all([refreshAccounts(), refreshGoals()])
    notifyDataChanged()
  }

  const handlePortfolioSyncFinish = () => {
    pendingSectionScrollRef.current = 'stocks'
    closeModal()
  }

  const handleSubmit = async (data) => {
    setSaving(true)
    setWriteError('')
    try {
      if (editing) {
        await updateAccount(editing.id, data)
      } else {
        await createAccount(data)
      }
      await Promise.all([refreshGoals(), refreshTransactions()])
      notifyDataChanged()
      closeModal()
    } catch (err) {
      setWriteError(
        err instanceof Error ? err.message : 'Could not save investment',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleToggleInclude = async (account) => {
    setWriteError('')
    try {
      await updateAccount(account.id, {
        includeInTotal: !account.includeInTotal,
      })
    } catch (err) {
      setWriteError(
        err instanceof Error ? err.message : 'Could not update investment',
      )
    }
  }

  const linkedDeleteTx = deleteTarget
    ? findLinkedTransactionForInvestment(deleteTarget.id, transactions)
    : null

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleteError('')
    try {
      await deleteAccount(deleteTarget.id)
      await Promise.all([refreshTransactions(), refreshGoals()])
      notifyDataChanged()
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Could not delete investment',
      )
    }
  }

  const handleMarkMaturedRequest = (accountId) => {
    const account = investmentAccounts.find((a) => a.id === accountId)
    if (account) {
      setMaturityError('')
      setMaturityConfirmTarget(account)
    }
  }

  const handleConfirmMarkMatured = async () => {
    if (!currentUser?.id || !maturityConfirmTarget) return
    const accountId = maturityConfirmTarget.id
    setMaturityError('')
    try {
      await markInvestmentMatured(accountId, currentUser.id)
      setMaturityConfirmTarget(null)
      await Promise.all([
        refreshAccounts(),
        refreshGoals(),
        refreshTransactions(),
      ])
      notifyDataChanged()
    } catch (err) {
      setMaturityError(
        err instanceof Error ? err.message : 'Could not mark investment matured',
      )
    }
  }

  const handleExport = () => {
    const csv = buildInvestmentsCsv(filteredOverview)
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`investments-${date}.csv`, csv)
  }

  const handleOpenSettlement = (accountId) => {
    const account = investmentAccounts.find((a) => a.id === accountId)
    if (account) setSettlementTarget(account)
  }

  const handleSettlement = async (destinationAccountId) => {
    if (!currentUser?.id || !settlementTarget) return
    setSettlementSaving(true)
    try {
      await settleMaturedInvestment(
        settlementTarget.id,
        currentUser.id,
        destinationAccountId,
      )
      setSettlementTarget(null)
      await Promise.all([
        refreshAccounts(),
        refreshGoals(),
        refreshTransactions(),
      ])
      notifyDataChanged()
    } finally {
      setSettlementSaving(false)
    }
  }

  // Steps aside while another dialog is open, then comes back up to date.
  const detailsAccount =
    modalOpen || deleteTarget ? null : (accountById.get(detailsId) ?? null)
  const detailsKey = detailsAccount
    ? OVERVIEW_SECTION_KEYS.find((key) =>
        overview[key].some((row) => row.id === detailsId),
      )
    : null

  return (
    <>
      <Header
        title='Investments'
        description='Portfolio holdings and maturities'
        action={
          <div className='flex gap-2'>
            {holdingCount > 0 ? (
              <Button
                variant='secondary'
                aria-label='Export CSV'
                title='Export CSV'
                onClick={handleExport}
                className='h-10 w-10 px-0! max-md:h-11 max-md:w-11'
              >
                <Download className='h-4 w-4' aria-hidden />
              </Button>
            ) : null}
            <AddButton what='investment' onClick={openCreate} />
          </div>
        }
      />

      {holdingCount === 0 ? (
        loading ? (
          <p className='text-sm text-on-surface-variant'>Loading investments…</p>
        ) : (
          <EmptyCard
            icon={LineChart}
            title='No investments yet'
            text='Add stocks, mutual funds, deposits, gold and more. The money is taken from the account you choose and recorded as a transaction.'
          >
            <Button onClick={openCreate}>Add investment</Button>
          </EmptyCard>
        )
      ) : (
        <div className='space-y-4 md:space-y-6'>
          <section aria-label='Total current value' className='kl-hero p-5 sm:p-6'>
            <h2 className='text-sm font-medium text-[#5eead4]'>
              Total current value
            </h2>
            <div className='mt-1 flex flex-wrap items-center gap-x-4 gap-y-2'>
              <p className='text-4xl font-extrabold tracking-tight tabular-nums sm:text-[52px] sm:leading-[60px]'>
                {format(total)}
              </p>
              {stocksGain.invested > 0 && stocksGain.gainLoss !== 0 ? (
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                    stocksGain.gainLoss > 0
                      ? 'bg-[#0d2e22] text-[#6ee7b7]'
                      : 'bg-[#35141c] text-[#fda4af]'
                  }`}
                >
                  {gainText(
                    stocksGain.gainLoss,
                    stocksGain.gainLossPercent,
                    format,
                  )}{' '}
                  on stocks
                </span>
              ) : null}
            </div>
            <p className='kl-hero-muted mt-1.5 text-sm tabular-nums'>
              {holdingCount} holding{holdingCount === 1 ? '' : 's'}
              {counted !== total
                ? ` · ${format(counted)} counted in net worth`
                : ''}
            </p>
          </section>

          <div className='grid gap-4 md:gap-6 lg:grid-cols-5'>
            <AllocationCard
              parts={parts}
              format={format}
              className={hasMaturities ? 'lg:col-span-3' : 'lg:col-span-5'}
            />
            {hasMaturities ? (
              <MaturitiesCard
                {...maturities}
                format={format}
                onMarkMatured={handleMarkMaturedRequest}
                onSettle={handleOpenSettlement}
                className='lg:col-span-2'
              />
            ) : null}
          </div>

          {holdingCount >= FILTERS_FROM || filtering ? (
            <div className='grid gap-2 sm:flex'>
              <SearchField
                label='Search holdings'
                value={search}
                onChange={setSearch}
                className='sm:w-64'
              />
              <select
                aria-label='Type'
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className='kl-control min-w-0 px-3 sm:ml-auto'
              >
                <option value=''>All types</option>
                {OVERVIEW_SECTION_KEYS.map((key) => (
                  <option key={key} value={INVESTMENT_SECTIONS[key].typeFilter}>
                    {INVESTMENT_SECTIONS[key].label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {visibleKeys.map((key) => (
            <HoldingSection
              key={key}
              id={sectionId(key)}
              sectionKey={key}
              label={INVESTMENT_SECTIONS[key].label}
              total={valueOf(filteredOverview[key])}
              rows={filteredOverview[key]}
              accountById={accountById}
              format={format}
              onSelect={(id) => {
                setWriteError('')
                setDetailsId(id)
              }}
            />
          ))}
          {visibleKeys.length === 0 ? (
            <EmptyCard title='No holdings match your search'>
              <Button
                variant='secondary'
                onClick={() => {
                  setSearch('')
                  setTypeFilter('')
                }}
              >
                Clear search
              </Button>
            </EmptyCard>
          ) : null}
        </div>
      )}

      {maturities.closed.length > 0 ? (
        <CollapsibleCard
          title={`Closed deposits (${maturities.closed.length})`}
          className='mt-4 md:mt-6'
        >
          <Facts
            rows={maturities.closed.map((row) => [
              row.investmentName,
              format(row.amount),
            ])}
          />
        </CollapsibleCard>
      ) : null}

      {detailsAccount && detailsKey ? (
        <HoldingSheet
          row={overview[detailsKey].find((row) => row.id === detailsId)}
          sectionKey={detailsKey}
          account={detailsAccount}
          format={format}
          error={writeError}
          onClose={() => {
            setDetailsId(null)
            setWriteError('')
          }}
          onToggleInclude={() => handleToggleInclude(detailsAccount)}
          onEdit={() => openEdit(detailsAccount)}
          onDelete={() => {
            setDeleteError('')
            setDeleteTarget(detailsAccount)
          }}
        />
      ) : null}

      <InvestmentModal
        open={modalOpen}
        title={editing ? 'Edit investment' : 'Add investment'}
        initial={editing}
        liquidAccounts={liquidAccounts}
        goals={activeGoals}
        existingAccounts={investmentAccounts}
        createAccount={syncCreateAccount}
        updateAccount={syncUpdateAccount}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onSyncComplete={handleSyncComplete}
        onPortfolioSyncFinish={handlePortfolioSyncFinish}
        submitLabel={editing ? 'Save changes' : 'Add investment'}
        loading={saving}
        error={writeError}
      />

      <InvestmentSettlementModal
        open={Boolean(settlementTarget)}
        investment={settlementTarget}
        amount={
          settlementTarget ? resolveSettlementAmount(settlementTarget) : 0
        }
        liquidAccounts={liquidAccounts}
        onClose={() => setSettlementTarget(null)}
        onSubmit={handleSettlement}
        loading={settlementSaving}
      />

      <ConfirmDialog
        open={Boolean(maturityConfirmTarget)}
        variant='warning'
        title='Mark as matured?'
        message={`Mark "${maturityConfirmTarget?.accountName ?? 'this investment'}" as matured? Balances will not change until you transfer proceeds to a bank account.`}
        cancelLabel='Cancel'
        confirmLabel='Mark matured'
        error={maturityError}
        onConfirm={handleConfirmMarkMatured}
        onCancel={() => {
          setMaturityConfirmTarget(null)
          setMaturityError('')
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant='destructive'
        confirmVariant='destructive'
        title='Delete investment?'
        message={
          linkedDeleteTx
            ? 'This will also remove the linked transaction and restore account balances. Dashboard totals, goal progress, and reports will update automatically.'
            : `Remove "${deleteTarget?.accountName}"? This holding has no linked investment transaction — only the account record will be deleted.`
        }
        detail={
          linkedDeleteTx
            ? `Ledger entry · ${format(linkedDeleteTx.amount)} will be reversed on your funding account.`
            : undefined
        }
        cancelLabel='Cancel'
        confirmLabel='Delete investment'
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError('')
        }}
      />
    </>
  )
}
