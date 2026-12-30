import dayjs from 'dayjs'
import { groupUpcomingObligations } from './obligations'
import { stripRichTextToPlainText } from './richText'

export const OBLIGATION_SORT_OPTIONS = [
  { value: 'due_date', label: 'Due date (soonest first)' },
  { value: 'amount_desc', label: 'Amount (high → low)' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'type', label: 'Type' },
]

export function obligationMatchesQuery(obligation, query) {
  const q = (query ?? '').trim().toLowerCase()
  if (!q) return true
  const name = String(obligation.name ?? '').toLowerCase()
  const notes = stripRichTextToPlainText(obligation.notes ?? '').toLowerCase()
  return name.includes(q) || notes.includes(q)
}

export function sortObligations(obligations = [], sortKey = 'due_date') {
  const list = [...obligations]
  const noDate = (o) => !o.dueDate

  switch (sortKey) {
    case 'amount_desc':
      return list.sort(
        (a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0),
      )
    case 'name':
      return list.sort((a, b) =>
        String(a.name ?? '').localeCompare(String(b.name ?? '')),
      )
    case 'type':
      return list.sort((a, b) =>
        String(a.frequency ?? '').localeCompare(String(b.frequency ?? '')),
      )
    case 'due_date':
    default:
      return list.sort((a, b) => {
        if (noDate(a) && noDate(b)) return 0
        if (noDate(a)) return 1
        if (noDate(b)) return -1
        return String(a.dueDate).localeCompare(String(b.dueDate))
      })
  }
}

/** Split into due-date groups after applying the search, type and sort. */
export function buildObligationBuckets(
  obligations = [],
  { query = '', typeFilter = '', sort = 'due_date' } = {},
  now = dayjs(),
) {
  const filtered = sortObligations(
    obligations.filter(
      (o) =>
        (!typeFilter || o.frequency === typeFilter) &&
        obligationMatchesQuery(o, query),
    ),
    sort,
  )
  const groups = groupUpcomingObligations(filtered, now)

  return {
    next7: sortObligations(groups.next7, sort),
    next30: sortObligations(groups.next30, sort),
    future: sortObligations(groups.future, sort),
    inactive: filtered.filter((o) => !o.isActive),
    filtered,
  }
}
