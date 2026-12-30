import { useMemo, useState } from 'react'
import { Target } from 'lucide-react'
import AddButton from '../components/layout/AddButton'
import Header from '../components/layout/Header'
import Button from '../components/ui/Button'
import CollapsibleCard from '../components/ui/CollapsibleCard'
import EmptyCard from '../components/ui/EmptyCard'
import ErrorNote from '../components/ui/ErrorNote'
import SearchField from '../components/ui/SearchField'
import StatTiles from '../components/ui/StatTiles'
import GoalCard from '../components/goals/GoalCard'
import GoalDetailsSheet from '../components/goals/GoalDetailsSheet'
import GoalFormModal from '../components/goals/GoalFormModal'
import GoalAllocationFormModal from '../components/goals/GoalAllocationFormModal'
import LinkInvestmentsModal from '../components/goals/LinkInvestmentsModal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useGoals } from '../context/GoalContext'
import { useAccounts } from '../context/AccountContext'
import { useFormatCurrency } from '../hooks/useFormatCurrency'
import { usePersistentState } from '../hooks/usePersistentState'
import { enrichAllocationsWithLiveBalances } from '../utils/allocationHealth'
import { formatPercent } from '../utils/format'
import {
  GOAL_SORT_OPTIONS,
  GOAL_STATUS_FILTER_OPTIONS,
  computeGoalsSummary,
  filterGoals,
  sortGoals,
} from '../utils/goalFilters'
import {
  filterVisibleGoals,
  isArchivedGoal,
} from '@shared/runtime/goalStatus.js'

// Below this many, searching and sorting is just clutter.
const FILTERS_FROM = 4

export default function Goals() {
  const {
    summaries,
    loading,
    createGoal,
    updateGoal,
    deleteGoal,
    createAllocation,
    updateAllocation,
    deleteAllocation,
    completeGoal,
    archiveGoal,
    refreshGoals,
  } = useGoals()
  const { investmentAccounts, liquidAccounts, updateAccount, refreshAccounts } =
    useAccounts()
  const { formatCurrencyShort: format, formatCurrencyBrief: brief } =
    useFormatCurrency()

  const [search, setSearch] = useState('')
  const [sort, setSort] = usePersistentState('goals:sort', 'target_date')
  const [statusFilter, setStatusFilter] = usePersistentState(
    'goals:statusFilter',
    '',
  )
  const [detailsId, setDetailsId] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [writeError, setWriteError] = useState('')
  const [allocationError, setAllocationError] = useState('')
  const [actionError, setActionError] = useState('')
  const [allocationModalOpen, setAllocationModalOpen] = useState(false)
  const [allocatingGoal, setAllocatingGoal] = useState(null)
  const [editingAllocation, setEditingAllocation] = useState(null)
  const [allocationSaving, setAllocationSaving] = useState(false)
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [linkingGoal, setLinkingGoal] = useState(null)
  const [linkSaving, setLinkSaving] = useState(false)
  const [moveConfirm, setMoveConfirm] = useState(null)
  const [unlinkTarget, setUnlinkTarget] = useState(null)
  const [unlinkGoal, setUnlinkGoal] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [completeTarget, setCompleteTarget] = useState(null)
  const [archiveTarget, setArchiveTarget] = useState(null)
  const [deleteAllocationTarget, setDeleteAllocationTarget] = useState(null)

  const summariesWithLiveBalances = useMemo(
    () =>
      summaries.map((summary) => ({
        ...summary,
        allocations: enrichAllocationsWithLiveBalances(
          summary.allocations ?? [],
          liquidAccounts,
        ),
      })),
    [summaries, liquidAccounts],
  )

  const visibleGoals = useMemo(
    () => filterVisibleGoals(summariesWithLiveBalances),
    [summariesWithLiveBalances],
  )

  const filteredGoals = useMemo(() => {
    const filtered = filterGoals(visibleGoals, {
      query: search,
      statusFilter,
    })
    return sortGoals(filtered, sort)
  }, [visibleGoals, search, statusFilter, sort])

  const goalsSummary = useMemo(
    () => computeGoalsSummary(visibleGoals),
    [visibleGoals],
  )

  const archivedGoals = useMemo(
    () => summariesWithLiveBalances.filter((g) => isArchivedGoal(g)),
    [summariesWithLiveBalances],
  )

  const filtering = Boolean(search.trim() || statusFilter)

  const linkedFor = (goalId) =>
    investmentAccounts.filter((a) => a.goalId === goalId)

  const openCreate = () => {
    setEditing(null)
    setWriteError('')
    setModalOpen(true)
  }

  const openEdit = (summary) => {
    setEditing(summary)
    setWriteError('')
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditing(null)
    setWriteError('')
  }

  const openAllocate = (summary) => {
    setAllocatingGoal(summary)
    setEditingAllocation(null)
    setAllocationError('')
    setAllocationModalOpen(true)
  }

  const openEditAllocation = (summary, allocation) => {
    setAllocatingGoal(summary)
    setEditingAllocation(allocation)
    setAllocationError('')
    setAllocationModalOpen(true)
  }

  const closeAllocationModal = () => {
    setAllocationError('')
    setAllocationModalOpen(false)
    setAllocatingGoal(null)
    setEditingAllocation(null)
  }

  const handleSubmit = async (payload) => {
    setSaving(true)
    setWriteError('')
    try {
      if (editing) {
        await updateGoal(editing.id, payload)
      } else {
        await createGoal(payload)
      }
      closeModal()
    } catch (err) {
      setWriteError(err instanceof Error ? err.message : 'Could not save goal')
    } finally {
      setSaving(false)
    }
  }

  const handleAllocationSubmit = async (payload) => {
    setAllocationSaving(true)
    setAllocationError('')
    try {
      if (editingAllocation) {
        await updateAllocation(editingAllocation.id, {
          allocatedAmount: payload.allocatedAmount,
          notes: payload.notes,
        })
      } else {
        await createAllocation(payload)
      }
      closeAllocationModal()
    } catch (err) {
      setAllocationError(
        err instanceof Error ? err.message : 'Could not save allocation',
      )
    } finally {
      setAllocationSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setActionError('')
    try {
      await deleteGoal(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete goal')
    }
  }

  const openLinkInvestments = (summary) => {
    setLinkingGoal(summary)
    setActionError('')
    setLinkModalOpen(true)
  }

  const closeLinkModal = () => {
    setActionError('')
    setLinkModalOpen(false)
    setLinkingGoal(null)
  }

  const syncGoalAndAccounts = async () => {
    await Promise.all([refreshGoals(), refreshAccounts()])
  }

  const performLink = async (investment) => {
    if (!linkingGoal) return
    setLinkSaving(true)
    setActionError('')
    try {
      await updateAccount(investment.id, { goalId: linkingGoal.id })
      await syncGoalAndAccounts()
      setMoveConfirm(null)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not link investment',
      )
    } finally {
      setLinkSaving(false)
    }
  }

  const handleLinkInvestment = (investment) => {
    if (!linkingGoal) return
    if (investment.goalId === linkingGoal.id) return
    if (investment.goalId && investment.goalId !== linkingGoal.id) {
      setMoveConfirm({
        investment,
        fromGoalName: investment.goalName || 'another goal',
      })
      return
    }
    performLink(investment)
  }

  const openUnlink = (summary, account) => {
    setUnlinkGoal(summary)
    setUnlinkTarget(account)
  }

  const handleConfirmUnlink = async () => {
    if (!unlinkTarget) return
    setLinkSaving(true)
    setActionError('')
    try {
      await updateAccount(unlinkTarget.id, { goalId: null })
      await syncGoalAndAccounts()
      setUnlinkTarget(null)
      setUnlinkGoal(null)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not unlink investment',
      )
    } finally {
      setLinkSaving(false)
    }
  }

  const handleConfirmDeleteAllocation = async () => {
    if (!deleteAllocationTarget) return
    setActionError('')
    try {
      await deleteAllocation(deleteAllocationTarget.allocation.id)
      setDeleteAllocationTarget(null)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not remove allocation',
      )
    }
  }

  const handleConfirmComplete = async () => {
    if (!completeTarget) return
    setActionError('')
    try {
      await completeGoal(completeTarget.id)
      setCompleteTarget(null)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not complete goal',
      )
    }
  }

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return
    setActionError('')
    try {
      await archiveGoal(archiveTarget.id)
      setArchiveTarget(null)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not archive goal',
      )
    }
  }

  const anotherDialogOpen = Boolean(
    modalOpen ||
      allocationModalOpen ||
      linkModalOpen ||
      moveConfirm ||
      unlinkTarget ||
      deleteTarget ||
      completeTarget ||
      archiveTarget ||
      deleteAllocationTarget,
  )
  // Steps aside while another dialog is open, then comes back up to date.
  const detailsGoal = anotherDialogOpen
    ? null
    : (summariesWithLiveBalances.find((g) => g.id === detailsId) ?? null)

  const openDetails = (goal) => {
    setActionError('')
    setDetailsId(goal.id)
  }

  const renderCards = (goals) => (
    <div className='grid gap-3 lg:grid-cols-2 lg:gap-4 xl:gap-6'>
      {goals.map((g) => (
        <GoalCard
          key={g.id}
          goal={g}
          linkedAccounts={linkedFor(g.id)}
          brief={brief}
          onSelect={() => openDetails(g)}
        />
      ))}
    </div>
  )

  return (
    <>
      <Header
        title='Goals'
        description='Long-term savings targets'
        action={<AddButton what='goal' onClick={openCreate} />}
      />

      {anotherDialogOpen || detailsGoal ? null : (
        <ErrorNote>{actionError}</ErrorNote>
      )}

      {summaries.length === 0 ? (
        loading ? (
          <p className='text-sm text-on-surface-variant'>Loading goals…</p>
        ) : (
          <EmptyCard
            icon={Target}
            title='No goals yet'
            text='Set a target amount, then link investments or reserve part of a bank balance towards it. No money is moved.'
          >
            <Button onClick={openCreate}>Add goal</Button>
          </EmptyCard>
        )
      ) : (
        <div className='space-y-4 md:space-y-6'>
          <StatTiles
            label='Goal totals'
            items={[
              {
                label: 'Total saved',
                shortLabel: 'Saved',
                value: format(goalsSummary.saved),
                shortValue: brief(goalsSummary.saved),
                detail: `${formatPercent(goalsSummary.percent)} of total target`,
                detailTone: 'text-success',
              },
              {
                label: 'Total target',
                shortLabel: 'Target',
                value: format(goalsSummary.target),
                shortValue: brief(goalsSummary.target),
                detail: `${format(goalsSummary.remaining)} remaining`,
              },
              {
                label: 'Goals on the go',
                shortLabel: 'Active',
                value: String(goalsSummary.activeCount),
                detail: goalsSummary.completedCount
                  ? `${goalsSummary.completedCount} completed`
                  : 'None completed yet',
              },
            ]}
          />

          {visibleGoals.length >= FILTERS_FROM || filtering ? (
            <div className='grid grid-cols-2 gap-2 md:flex'>
              <SearchField
                label='Search goals'
                value={search}
                onChange={setSearch}
                className='max-md:col-span-2 md:w-64'
              />
              <select
                aria-label='Status'
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className='kl-control min-w-0 px-3 md:ml-auto'
              >
                {GOAL_STATUS_FILTER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                aria-label='Sort'
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className='kl-control min-w-0 px-3'
              >
                {GOAL_SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {filteredGoals.length > 0 ? renderCards(filteredGoals) : null}
          {filteredGoals.length === 0 && filtering ? (
            <EmptyCard title='No goals match your search'>
              <Button
                variant='secondary'
                onClick={() => {
                  setSearch('')
                  setStatusFilter('')
                }}
              >
                Clear search
              </Button>
            </EmptyCard>
          ) : null}

          {archivedGoals.length > 0 ? (
            <CollapsibleCard title={`Archived goals (${archivedGoals.length})`}>
              {renderCards(archivedGoals)}
            </CollapsibleCard>
          ) : null}
        </div>
      )}

      {detailsGoal ? (
        <GoalDetailsSheet
          goal={detailsGoal}
          linkedAccounts={linkedFor(detailsGoal.id)}
          format={format}
          error={actionError}
          onClose={() => {
            setDetailsId(null)
            setActionError('')
          }}
          onEdit={() => openEdit(detailsGoal)}
          onDelete={() => setDeleteTarget(detailsGoal)}
          onAllocate={() => openAllocate(detailsGoal)}
          onLinkInvestments={() => openLinkInvestments(detailsGoal)}
          onUnlinkInvestment={(account) => openUnlink(detailsGoal, account)}
          onEditAllocation={(alloc) => openEditAllocation(detailsGoal, alloc)}
          onDeleteAllocation={(allocation) =>
            setDeleteAllocationTarget({ goal: detailsGoal, allocation })
          }
          onComplete={() => setCompleteTarget(detailsGoal)}
          onArchive={() => setArchiveTarget(detailsGoal)}
        />
      ) : null}

      {modalOpen ? (
        <GoalFormModal
          key={editing?.id ?? 'new-goal'}
          initial={editing}
          onClose={closeModal}
          onSubmit={handleSubmit}
          loading={saving}
          submitError={writeError}
        />
      ) : null}

      {allocationModalOpen && allocatingGoal ? (
        <GoalAllocationFormModal
          key={editingAllocation?.id ?? `allocate-${allocatingGoal.id}`}
          goal={allocatingGoal}
          liquidAccounts={liquidAccounts}
          summaries={summaries}
          initial={editingAllocation}
          onClose={closeAllocationModal}
          onSubmit={handleAllocationSubmit}
          loading={allocationSaving}
          submitError={allocationError}
        />
      ) : null}

      {linkModalOpen && linkingGoal ? (
        <LinkInvestmentsModal
          key={`link-${linkingGoal.id}`}
          goal={linkingGoal}
          investments={investmentAccounts}
          onClose={closeLinkModal}
          onLink={handleLinkInvestment}
          loading={linkSaving}
          error={actionError}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(moveConfirm)}
        title='Move investment to this goal?'
        message={
          moveConfirm
            ? `"${moveConfirm.investment.accountName}" is currently linked to ${moveConfirm.fromGoalName}. Move it to "${linkingGoal?.name}" instead?`
            : ''
        }
        detail='Only the goal link changes. The investment and its value stay the same.'
        confirmLabel='Move to this goal'
        cancelLabel='Keep existing goal'
        error={actionError}
        onConfirm={() => moveConfirm && performLink(moveConfirm.investment)}
        onCancel={() => {
          setMoveConfirm(null)
          setActionError('')
        }}
      />

      <ConfirmDialog
        open={Boolean(unlinkTarget)}
        title='Unlink investment?'
        message={
          unlinkTarget && unlinkGoal
            ? `Remove the link between "${unlinkTarget.accountName}" and "${unlinkGoal.name}"? The investment will not be deleted.`
            : ''
        }
        confirmLabel='Unlink'
        cancelLabel='Cancel'
        error={actionError}
        onConfirm={handleConfirmUnlink}
        onCancel={() => {
          setUnlinkTarget(null)
          setUnlinkGoal(null)
          setActionError('')
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant='destructive'
        confirmVariant='destructive'
        title='Delete goal?'
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? Linked investments will be unassigned and allocated funds removed. Account balances are unchanged.`
            : ''
        }
        confirmLabel='Delete goal'
        cancelLabel='Cancel'
        error={actionError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteTarget(null)
          setActionError('')
        }}
      />

      <ConfirmDialog
        open={Boolean(completeTarget)}
        title='Mark goal complete?'
        message={
          completeTarget
            ? `Mark "${completeTarget.name}" as complete? Linked investments and allocations will stay as they are.`
            : ''
        }
        confirmLabel='Mark complete'
        cancelLabel='Cancel'
        error={actionError}
        onConfirm={handleConfirmComplete}
        onCancel={() => {
          setCompleteTarget(null)
          setActionError('')
        }}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title='Archive goal?'
        message={
          archiveTarget
            ? `Archive "${archiveTarget.name}"? It will be hidden from active dashboards but kept in reports.`
            : ''
        }
        confirmLabel='Archive'
        cancelLabel='Cancel'
        error={actionError}
        onConfirm={handleConfirmArchive}
        onCancel={() => {
          setArchiveTarget(null)
          setActionError('')
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteAllocationTarget)}
        variant='destructive'
        confirmVariant='destructive'
        title='Remove allocation?'
        message={
          deleteAllocationTarget
            ? `Remove ${deleteAllocationTarget.allocation.accountName} allocation of ${format(deleteAllocationTarget.allocation.allocatedAmount)} from "${deleteAllocationTarget.goal.name}"? Account balance will not change.`
            : ''
        }
        confirmLabel='Remove allocation'
        cancelLabel='Cancel'
        error={actionError}
        onConfirm={handleConfirmDeleteAllocation}
        onCancel={() => {
          setDeleteAllocationTarget(null)
          setActionError('')
        }}
      />
    </>
  )
}
