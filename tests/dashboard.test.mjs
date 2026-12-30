import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'
import {
  buildDashboardInsights,
  buildNetWorthPoints,
  compareWithLastMonth,
  formatDueLabel,
  getNetWorthChange,
  getTopSpending,
  getUpcomingPayments,
} from '../src/utils/dashboardSummary.js'

const now = dayjs('2026-12-15T10:00:00')
const money = (n) => `Rs ${n}`

test('net worth chart uses the last snapshot of each month and today’s live value', () => {
  const points = buildNetWorthPoints(
    [
      { snapshotDate: '2026-12-15', netWorth: 1 },
      { snapshotDate: '2026-10-31', netWorth: 110 },
      { snapshotDate: '2026-10-02', netWorth: 90 },
      { snapshotDate: '2026-06-30', netWorth: 5 },
      { snapshotDate: '2026-07-01', netWorth: 100 },
    ],
    150,
    now,
  )
  assert.deepEqual(
    points.map((p) => [p.label, p.value]),
    [['Jul', 100], ['Oct', 110], ['Dec', 150]],
  )
  assert.deepEqual(getNetWorthChange(points), { amount: 50, percent: 50, since: 'Jul' })
})

test('net worth chart falls back to days in the first month', () => {
  const points = buildNetWorthPoints([{ snapshotDate: '2026-12-10', netWorth: -20 }], 30, now)
  assert.deepEqual(points.map((p) => p.label), ['10 Dec', '15 Dec'])
  assert.equal(getNetWorthChange(points).percent, null)
  assert.equal(getNetWorthChange(buildNetWorthPoints(null, 30, now)), null)
})

test('month comparison only counts the same days of last month', () => {
  const transactions = [
    { type: 'expense', date: '2026-11-10', amount: 100 },
    { type: 'expense', date: '2026-11-28', amount: 900 },
    { type: 'expense', date: '2026-12-03', amount: 150 },
    { type: 'income', date: '2026-12-03', amount: 999 },
  ]
  assert.equal(compareWithLastMonth(transactions, 'expense', now), 50)
  assert.equal(compareWithLastMonth(transactions, 'income', now), null)
  // 28 Feb is a month end, so it is compared with all of January.
  const feb = [
    { type: 'expense', date: '2026-01-31', amount: 100 },
    { type: 'expense', date: '2026-02-01', amount: 50 },
  ]
  assert.equal(compareWithLastMonth(feb, 'expense', dayjs('2026-02-28')), -50)
})

test('spending beyond the top groups is rolled into one row', () => {
  const rows = Array.from({ length: 8 }, (_, i) => ({ group: `G${i}`, amount: i + 1, percent: ((i + 1) / 36) * 100 }))
  const top = getTopSpending(rows)
  assert.equal(top.length, 6)
  assert.deepEqual([top[0].name, top[5].name, top[5].amount], ['G7', '3 more groups', 6])
  assert.equal(top.reduce((s, r) => s + r.amount, 0), 36)
  assert.deepEqual(getTopSpending(undefined), [])
})

test('payments are ordered by urgency and labelled', () => {
  const payments = getUpcomingPayments(
    [
      { id: 1, isActive: true, dueDate: '2026-12-20' },
      { id: 2, isActive: false, dueDate: '2026-12-01' },
      { id: 3, isActive: true, dueDate: '2026-12-14' },
      { id: 4, isActive: true, dueDate: '2026-12-15' },
    ],
    now,
  )
  assert.deepEqual(payments.map((p) => [p.id, formatDueLabel(p.days)]), [
    [3, 'Overdue'],
    [4, 'Due today'],
    [1, 'Due in 5 days'],
  ])
})

test('insights show at most three, most urgent first', () => {
  const insights = buildDashboardInsights({
    payments: [
      { name: 'EMI', amount: 10, days: -2, dueDate: '2026-12-13' },
      { name: 'Rent', amount: 20, days: 2, dueDate: '2026-12-17' },
    ],
    budgets: [{ categoryName: 'Food', status: 'exceeded', actual: 12, budgeted: 10, variance: 2 }],
    spending: [{ name: 'Living', amount: 60, percent: 60 }, { name: 'Car', amount: 40, percent: 40 }],
    income: 200,
    expense: 100,
    money,
  })
  assert.deepEqual(insights.map((i) => i.id), ['overdue', 'over-budget', 'due-soon'])
  assert.equal(insights[0].detail, 'Rs 10 to pay')
  assert.deepEqual(buildDashboardInsights({ money }), [])
})
