import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Wallet } from 'lucide-react'
import Header from '../components/layout/Header'
import Button from '../components/ui/Button'
import AccountTile from '../components/accounts/AccountTile'
import AccountModal from '../components/accounts/AccountModal'
import AccountFilters from '../components/accounts/AccountFilters'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useAccounts } from '../context/AccountContext'
import { useTransactions } from '../context/TransactionContext'
import { useDataRefresh } from '../context/DataRefreshContext'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { usePersistentState } from '../hooks/usePersistentState'
import {
  getCurrentMonthSpend,
  getOutstanding,
  isCreditCardAccount,
} from '../utils/creditCard'
import {
  filterAccounts,
  getAccountSections,
  sortAccounts,
} from '../utils/accountFilters'
import AccountDetailsDialog from '../components/accounts/AccountDetailsDialog'
import ReconcileAccountDialog from '../components/accounts/ReconcileAccountDialog'
import ReconciliationHistoryDialog from '../components/accounts/ReconciliationHistoryDialog'
import {
  createAccountReconciliation,
  fetchReconciliationsByAccountId,
} from '../services/reconciliationApi'

export default function Accounts() {
  const {
    operationalAccounts,
    wealthSummary,
    loading,
    createAccount,
    updateAccount,
    deleteAccount,
    refreshAccounts,
  } = useAccounts()
  const { transactions } = useTransactions()
  const { notifyDataChanged } = useDataRefresh()
  const { formatCurrencyShort: format } = useFormatCurrency()
  const navigate = useNavigate()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [writeError, setWriteError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [reconcileOpen, setReconcileOpen] = useState(false)
  const [reconcileAccount, setReconcileAccount] = useState(null)
  const [reconcileSaving, setReconcileSaving] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyAccount, setHistoryAccount] = useState(null)
  const [historyRows, setHistoryRows] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsId, setDetailsId] = useState(null)
  const detailsAccount =
    operationalAccounts.find((a) => a.id === detailsId) ?? null
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [search, setSearch] = useState('')
  const [sort, setSort] = usePersistentState('accounts:sort', '')
  const [sectionKey, setSectionKey] = useState('')

  const allSections = useMemo(
    () => getAccountSections(operationalAccounts),
    [operationalAccounts],
  )
  const activeKey = allSections.some((s) => s.key === sectionKey)
    ? sectionKey
    : ''
  const sections = useMemo(
    () =>
      getAccountSections(
        sortAccounts(filterAccounts(operationalAccounts, search), sort),
      ).filter((s) => !activeKey || s.key === activeKey),
    [operationalAccounts, search, sort, activeKey],
  )

  // The headline only counts accounts that are part of net worth.
  const included = operationalAccounts.filter((a) => a.includeInTotal)
  const debt = included.reduce(
    (sum, a) => sum + (isCreditCardAccount(a) ? getOutstanding(a) : 0),
    0,
  )
  const breakdown = [
    ...getAccountSections(included)
      .filter((s) => s.key !== 'card')
      .map((s) => `${s.label} ${format(s.total)}`),
    ...(debt > 0 ? [`Card debt ${format(debt)}`] : []),
  ]

  const cardCount = operationalAccounts.filter(isCreditCardAccount).length
  const cashCount = operationalAccounts.length - cardCount
  const countText = [
    `${cashCount} cash and bank account${cashCount === 1 ? '' : 's'}`,
    ...(cardCount > 0
      ? [`${cardCount} credit card${cardCount === 1 ? '' : 's'}`]
      : []),
  ].join(' · ')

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

  const handleSubmit = async (data) => {
    setSaving(true)
    setWriteError('')
    try {
      if (editing) {
        const updated = await updateAccount(editing.id, data)
        setEditing(updated)
      } else {
        await createAccount(data)
        closeModal()
      }
    } catch (err) {
      setWriteError(err instanceof Error ? err.message : 'Could not save account')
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
        err instanceof Error ? err.message : 'Could not update account',
      )
    }
  }

  const handleDelete = (account) => {
    setDeleteError('')
    setDeleteTarget(account)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const id = deleteTarget.id
    setDeleteError('')
    try {
      await deleteAccount(id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Could not delete account',
      )
    }
  }

  const handleViewTransactions = (account) => {
    navigate(`/transactions?account=${encodeURIComponent(account.id)}`)
  }

  const openDetails = (account) => {
    setWriteError('')
    setDetailsId(account.id)
    setDetailsOpen(true)
  }

  const closeDetails = () => {
    setDetailsOpen(false)
    setDetailsId(null)
    setWriteError('')
  }

  const handleDetailsAccountUpdated = async (updated) => {
    if (editing?.id === updated?.id) {
      setEditing(updated)
    }
    await refreshAccounts()
    notifyDataChanged()
  }

  const openReconcile = (account) => {
    closeDetails()
    setReconcileAccount(account)
    setReconcileOpen(true)
  }

  const closeReconcile = () => {
    setReconcileOpen(false)
    setReconcileAccount(null)
  }

  const handleReconcileConfirm = async (payload) => {
    setReconcileSaving(true)
    try {
      await createAccountReconciliation(payload)
      closeReconcile()
      await refreshAccounts()
      notifyDataChanged()
    } finally {
      setReconcileSaving(false)
    }
  }

  const openHistory = async (account) => {
    closeDetails()
    setHistoryAccount(account)
    setHistoryOpen(true)
    setHistoryLoading(true)
    try {
      const rows = await fetchReconciliationsByAccountId(account.id, {
        limit: 100,
        userId: account.userId,
      })
      setHistoryRows(rows)
    } finally {
      setHistoryLoading(false)
    }
  }

  const closeHistory = () => {
    setHistoryOpen(false)
    setHistoryAccount(null)
    setHistoryRows([])
    setHistoryLoading(false)
  }

  return (
    <>
      <Header
        title='Accounts'
        description={
          operationalAccounts.length > 0
            ? countText
            : 'Your bank accounts, cash and credit cards'
        }
        action={
          <Button onClick={openCreate} className='h-10 max-md:h-11'>
            <Plus className='h-4 w-4' aria-hidden />
            <span>
              Add<span className='max-sm:sr-only'> account</span>
            </span>
          </Button>
        }
      />

      {operationalAccounts.length === 0 ? (
        <div className='kl-card flex flex-col items-center justify-center py-16 text-center'>
          {loading ? (
            <p className='text-sm text-on-surface-variant'>Loading accounts…</p>
          ) : (
            <>
              <Wallet
                className='mb-3 h-10 w-10 text-on-surface-variant'
                aria-hidden
              />
              <p className='text-sm font-semibold text-on-surface'>
                No accounts yet
              </p>
              <p className='mt-1 text-sm text-on-surface-variant'>
                Add your first account or credit card to start tracking.
              </p>
              <Button className='mt-4' onClick={openCreate}>
                <Plus className='h-4 w-4' aria-hidden />
                Add account
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          <section
            aria-label='Cash available'
            className='kl-hero mb-4 p-5 sm:p-6 md:mb-6'
          >
            <h2 className='text-sm font-medium text-[#5eead4]'>
              Cash available
            </h2>
            <p className='mt-1 text-4xl font-extrabold tracking-tight tabular-nums sm:text-[52px] sm:leading-[60px]'>
              {format(wealthSummary.cashAvailable)}
            </p>
            <p className='kl-hero-muted mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm tabular-nums'>
              {breakdown.map((text) => (
                <span key={text}>{text}</span>
              ))}
            </p>
          </section>

          <AccountFilters
            search={search}
            onSearchChange={setSearch}
            sections={allSections}
            section={activeKey}
            onSectionChange={setSectionKey}
            sort={sort}
            onSortChange={setSort}
          />

          {sections.length === 0 ? (
            <div className='kl-card py-12 text-center'>
              <p className='text-sm text-on-surface-variant'>
                No accounts match your search.
              </p>
              <Button
                variant='secondary'
                className='mt-4'
                onClick={() => {
                  setSearch('')
                  setSectionKey('')
                }}
              >
                Clear search
              </Button>
            </div>
          ) : (
            <div className='space-y-6'>
              {sections.map((s) => (
                <section key={s.key} aria-label={s.label}>
                  <div className='mb-3 flex items-baseline justify-between gap-3'>
                    <h2 className='text-[17px] font-bold tracking-tight text-on-surface'>
                      {s.label}
                    </h2>
                    <p className='text-[13px] text-on-surface-variant tabular-nums'>
                      {format(s.total)}
                      {s.key === 'card' ? ' used' : ''}
                    </p>
                  </div>
                  <div className='grid gap-3 lg:grid-cols-2 lg:gap-4 xl:gap-6'>
                    {s.accounts.map((account) => (
                      <AccountTile
                        key={account.id}
                        account={account}
                        format={format}
                        onSelect={() => openDetails(account)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <AccountModal
        open={modalOpen}
        title={editing ? 'Edit account' : 'Add account'}
        initial={editing}
        accountContext='liquid'
        onClose={closeModal}
        onSubmit={handleSubmit}
        submitLabel={editing ? 'Save changes' : 'Add account'}
        loading={saving}
        error={writeError}
      />

      <AccountDetailsDialog
        open={detailsOpen}
        account={detailsAccount}
        onClose={closeDetails}
        onReconcile={openReconcile}
        onViewReconciliationHistory={openHistory}
        onEdit={(account) => {
          closeDetails()
          openEdit(account)
        }}
        onDelete={(account) => {
          closeDetails()
          handleDelete(account)
        }}
        onToggleInclude={handleToggleInclude}
        onViewTransactions={handleViewTransactions}
        onAccountUpdated={handleDetailsAccountUpdated}
        monthSpend={
          isCreditCardAccount(detailsAccount)
            ? getCurrentMonthSpend(transactions, detailsAccount.id)
            : null
        }
        error={writeError}
      />

      <ReconcileAccountDialog
        key={
          reconcileOpen
            ? `${reconcileAccount?.id ?? 'none'}:${reconcileAccount?.currentBalance ?? 0}`
            : 'closed'
        }
        open={reconcileOpen}
        account={reconcileAccount}
        onConfirm={handleReconcileConfirm}
        onCancel={closeReconcile}
        loading={reconcileSaving}
      />

      <ReconciliationHistoryDialog
        open={historyOpen}
        account={historyAccount}
        rows={historyRows}
        loading={historyLoading}
        onClose={closeHistory}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant='destructive'
        confirmVariant='destructive'
        title='Delete account?'
        message={
          deleteTarget
            ? `"${deleteTarget.accountName}" and all transactions linked to it will be permanently removed.`
            : ''
        }
        cancelLabel='Cancel'
        confirmLabel='Delete account'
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
