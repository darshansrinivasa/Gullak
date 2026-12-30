import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import dayjs from 'dayjs'
import {
  isActiveGoal,
  isCompletedGoal,
  isGoalEligibleForCompletion,
} from '@shared/runtime/goalStatus.js'
import { getGoalAllocationHealthSummary } from '../../utils/allocationHealth'
import GoalProgressRing from './GoalProgressRing'

function fundedBy(goal, linkedAccounts) {
  const names = [
    ...(goal.allocations ?? []).map((a) => a.accountName),
    ...linkedAccounts.map((a) => a.accountName),
  ]
  if (names.length === 0) return 'Not funded yet'
  if (names.length <= 2) return `Funded by: ${names.join(' & ')}`
  return `Funded by: ${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
}

/** One goal. Selecting it opens the details, where every action lives. */
export default function GoalCard({ goal, linkedAccounts, brief, onSelect }) {
  const finished = !isActiveGoal(goal)
  const saved = finished
    ? (goal.finalProgressAmount ?? goal.currentAmount)
    : goal.currentAmount
  const { hasUnderfunded } = getGoalAllocationHealthSummary(
    goal.allocations ?? [],
  )

  let status = null
  if (isCompletedGoal(goal)) {
    status = { icon: CheckCircle2, text: 'Completed', tone: 'text-success' }
  } else if (isGoalEligibleForCompletion(goal)) {
    status = { icon: CheckCircle2, text: 'Target reached', tone: 'text-success' }
  } else if (!finished && hasUnderfunded) {
    status = {
      icon: AlertTriangle,
      text: 'Reserved more than the account holds',
      tone: 'text-warning',
    }
  }
  const StatusIcon = status?.icon

  let dateText = 'No target date'
  if (finished && goal.completionDate) {
    dateText = `Completed ${dayjs(goal.completionDate).format('D MMM YYYY')}`
  } else if (goal.targetDate) {
    dateText = `Target date: ${dayjs(goal.targetDate).format('D MMM YYYY')}`
  }

  return (
    <button
      type='button'
      onClick={onSelect}
      className='kl-card flex w-full min-w-0 items-center gap-4 text-left transition-colors duration-150 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-6'
    >
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-[17px] font-bold tracking-tight text-on-surface'>
          {goal.name}
        </span>
        <span className='mt-1 block tabular-nums'>
          <span className='text-xl font-bold tracking-tight text-on-surface sm:text-[26px] sm:leading-8'>
            {brief(saved)}
          </span>{' '}
          <span className='text-sm text-on-surface-variant'>
            of {brief(goal.targetAmount)}
          </span>
        </span>
        <span className='mt-1.5 block text-xs text-on-surface-variant'>
          {dateText}
        </span>
        {finished ? null : (
          <span className='mt-1 line-clamp-2 text-xs text-on-surface-variant'>
            {fundedBy(goal, linkedAccounts)}
          </span>
        )}
        {status ? (
          <span
            className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${status.tone}`}
          >
            <StatusIcon className='h-3.5 w-3.5 shrink-0' aria-hidden />
            {status.text}
          </span>
        ) : null}
      </span>
      <GoalProgressRing percent={goal.progressPercent} />
    </button>
  )
}
