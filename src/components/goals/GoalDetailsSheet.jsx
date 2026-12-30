import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Link2,
  Pencil,
  PiggyBank,
  Trash2,
} from 'lucide-react'
import {
  GOAL_STATUS_LABELS,
  isActiveGoal,
  isCompletedGoal,
  isGoalEligibleForCompletion,
} from '@shared/runtime/goalStatus.js'
import { getGoalAllocationHealthSummary } from '../../utils/allocationHealth'
import { formatDate } from '../../utils/format'
import { stripRichTextToPlainText } from '../../utils/richText'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import Facts from '../ui/Facts'
import ProgressBar from '../ui/ProgressBar'
import Sheet from '../ui/Sheet'
import AllocatedFundsList from './AllocatedFundsList'
import LinkedInvestmentsList from './LinkedInvestmentsList'

function Part({ title, children }) {
  return (
    <section aria-label={title}>
      <h3 className='mb-2 text-sm font-bold text-on-surface'>{title}</h3>
      {children}
    </section>
  )
}

export default function GoalDetailsSheet({
  goal,
  linkedAccounts,
  format,
  error,
  onClose,
  onEdit,
  onDelete,
  onAllocate,
  onLinkInvestments,
  onUnlinkInvestment,
  onEditAllocation,
  onDeleteAllocation,
  onComplete,
  onArchive,
}) {
  const active = isActiveGoal(goal)
  const completed = isCompletedGoal(goal)
  const allocations = goal.allocations ?? []
  const { hasUnderfunded } = getGoalAllocationHealthSummary(allocations)
  const saved = active
    ? goal.currentAmount
    : (goal.finalProgressAmount ?? goal.currentAmount)
  const notes = stripRichTextToPlainText(goal.notes ?? '')?.trim()

  return (
    <Sheet title={goal.name} onClose={onClose}>
      <div className='space-y-6'>
        <div>
          <p className='tabular-nums'>
            <span className='text-3xl font-extrabold tracking-tight'>
              {format(saved)}
            </span>{' '}
            <span className='text-sm text-on-surface-variant'>
              of {format(goal.targetAmount)}
            </span>
          </p>
          <ProgressBar
            label={`${goal.name} progress`}
            percent={goal.progressPercent}
            className='mt-3'
          />
        </div>

        <ErrorNote className=''>{error}</ErrorNote>

        {isGoalEligibleForCompletion(goal) ? (
          <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg bg-primary-container px-4 py-3 text-sm text-on-primary-container'>
            <span className='flex items-center gap-2'>
              <CheckCircle2 className='h-4 w-4 shrink-0' aria-hidden />
              You have reached this target.
            </span>
            <Button size='sm' onClick={onComplete}>
              Mark goal complete
            </Button>
          </div>
        ) : null}

        {active && hasUnderfunded ? (
          <p
            role='alert'
            className='flex items-start gap-2 rounded-lg bg-warning/10 px-4 py-3 text-sm text-warning'
          >
            <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0' aria-hidden />
            An account below now holds less than the amount reserved from it.
          </p>
        ) : null}

        <Facts
          rows={[
            active && ['From investments', format(goal.investmentAmount ?? 0)],
            active && ['Reserved in accounts', format(goal.allocatedAmount ?? 0)],
            active && ['Still needed', format(goal.remainingAmount)],
            [
              'Target date',
              goal.targetDate ? formatDate(goal.targetDate) : 'Not set',
            ],
            goal.completionDate && ['Completed', formatDate(goal.completionDate)],
            !active && ['Status', GOAL_STATUS_LABELS[goal.status]],
            notes && ['Notes', notes],
          ].filter(Boolean)}
        />

        {active || linkedAccounts.length > 0 ? (
          <Part title='Linked investments'>
            <LinkedInvestmentsList
              accounts={linkedAccounts}
              onUnlink={active ? onUnlinkInvestment : undefined}
            />
          </Part>
        ) : null}

        {active || allocations.length > 0 ? (
          <Part title='Reserved from accounts'>
            <AllocatedFundsList
              allocations={allocations}
              onEdit={active ? onEditAllocation : undefined}
              onDelete={active ? onDeleteAllocation : undefined}
            />
          </Part>
        ) : null}

        <div className='grid gap-2 sm:grid-cols-2'>
          {active ? (
            <>
              <Button className='h-11' onClick={onAllocate}>
                <PiggyBank className='h-4 w-4' aria-hidden />
                Allocate funds
              </Button>
              <Button
                variant='secondary'
                className='h-11'
                onClick={onLinkInvestments}
              >
                <Link2 className='h-4 w-4' aria-hidden />
                Link investments
              </Button>
              <Button variant='secondary' className='h-11' onClick={onEdit}>
                <Pencil className='h-4 w-4' aria-hidden />
                Edit goal
              </Button>
            </>
          ) : null}
          {completed ? (
            <Button variant='secondary' className='h-11' onClick={onArchive}>
              <Archive className='h-4 w-4' aria-hidden />
              Archive goal
            </Button>
          ) : null}
          <Button
            variant='ghost'
            className='h-11 text-error!'
            onClick={onDelete}
          >
            <Trash2 className='h-4 w-4' aria-hidden />
            Delete goal
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
