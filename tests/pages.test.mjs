import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'
import { budgetLevel } from '../src/utils/budgetView.js'
import {
  daysUntilDue,
  dueText,
  suggestNextDueDate,
} from '../src/utils/obligations.js'
import { sectionKeyFromUrlParam } from '../src/utils/reportSections.js'

test('payments say how soon they are due', () => {
  const now = dayjs('2026-12-30T23:30:00')
  const days = (dueDate) => daysUntilDue({ dueDate }, now)
  assert.equal(dueText(days('2026-12-30')), 'Due today')
  assert.equal(dueText(days('2026-12-31')), 'Due tomorrow')
  assert.equal(dueText(days('2027-01-04')), 'Due in 5 days')
  assert.equal(dueText(days('2026-12-29')), 'Overdue by 1 day')
})

test('the next due date is a month on, or a year for insurance', () => {
  const next = (dueDate, frequency) => suggestNextDueDate({ dueDate, frequency })
  assert.equal(next('2027-01-31', 'rent'), '2027-02-28')
  assert.equal(next('2027-01-09', 'insurance'), '2028-01-09')
})

test('budget colours follow spending, the limit and the warning level', () => {
  const level = (spent, extra) =>
    budgetLevel({ spent, limit: 1000, warnAt: 80, ...extra })
  assert.equal(level(799), 'ok')
  assert.equal(level(800), 'near')
  assert.equal(level(800, { warningsOn: false }), 'ok')
  assert.equal(level(1000), 'ok')
  assert.equal(level(1001), 'over')
})

test('older report links still open the right section', () => {
  assert.equal(sectionKeyFromUrlParam('budget-analytics'), 'budget')
  assert.equal(sectionKeyFromUrlParam('report-goals'), 'goals')
  assert.equal(sectionKeyFromUrlParam('nonsense'), null)
  assert.equal(sectionKeyFromUrlParam(null), null)
})
