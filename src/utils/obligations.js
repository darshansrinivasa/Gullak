import dayjs from 'dayjs'

export const OBLIGATION_TYPES = [
  { value: 'rent', label: 'Rent' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'emi', label: 'EMI' },
  { value: 'sip', label: 'SIP' },
  { value: 'rd_contribution', label: 'RD Contribution' },
  { value: 'credit_card_payment', label: 'Credit Card Payment' },
  { value: 'other', label: 'Other' },
]

export function obligationTypeLabel(value) {
  return OBLIGATION_TYPES.find((t) => t.value === value)?.label ?? 'Other'
}

export function groupUpcomingObligations(obligations, now = dayjs()) {
  const upcoming = (obligations ?? [])
    .filter((o) => o?.isActive)
    .map((o) => ({ ...o, _due: dayjs(o.dueDate) }))
    .filter((o) => o._due.isValid())
    .sort((a, b) => a._due.valueOf() - b._due.valueOf())

  const next7 = []
  const next30 = []
  const future = []

  for (const o of upcoming) {
    const diffDays = o._due.startOf('day').diff(now.startOf('day'), 'day')
    if (diffDays < 0) {
      // past due: treat as "Next 7 Days" so it stays visible/urgent
      next7.push(o)
    } else if (diffDays <= 7) {
      next7.push(o)
    } else if (diffDays <= 30) {
      next30.push(o)
    } else {
      future.push(o)
    }
  }

  return { next7, next30, future }
}

export function sumAmounts(list) {
  return (list ?? []).reduce((acc, o) => acc + (Number(o.amount) || 0), 0)
}

/** Whole days from today until the due date. Negative when it has passed. */
export function daysUntilDue(obligation, now = dayjs()) {
  return dayjs(obligation.dueDate)
    .startOf('day')
    .diff(now.startOf('day'), 'day')
}

export function dueText(days) {
  if (!Number.isFinite(days)) return 'No due date'
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  if (days < 0) return `Overdue by ${-days} day${days === -1 ? '' : 's'}`
  return `Due in ${days} days`
}

/** A starting guess for the next payment: yearly for insurance, else monthly. */
export function suggestNextDueDate(obligation) {
  return dayjs(obligation.dueDate)
    .add(1, obligation.frequency === 'insurance' ? 'year' : 'month')
    .format('YYYY-MM-DD')
}
