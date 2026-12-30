import assert from 'node:assert/strict'
import fs from 'node:fs'
import { after, before, test } from 'node:test'
import { buildSetupSql } from '../scripts/build-setup-sql.mjs'
import { asUser, createTestDb, rpc, USER_A, USER_B } from './helpers.mjs'

let db
let a
let b
let bank
let cash

const TABLES = [
  'users', 'category_groups', 'categories', 'financial_goals', 'accounts',
  'goal_account_allocations', 'transactions', 'budgets', 'user_preferences',
  'investment_details', 'obligations', 'net_worth_history',
  'account_reconciliation', 'attachments',
]

const select = async (user, sql, params) =>
  (await asUser(db, user, (tx) => tx.query(sql, params))).rows
const balance = async (id) =>
  Number((await select(USER_A, 'SELECT current_balance FROM accounts WHERE id = $1', [id]))[0].current_balance)
const category = async (type) =>
  (await select(USER_A, 'SELECT id FROM categories WHERE type = $1 LIMIT 1', [type]))[0].id
const setup = (user, name, currentBalance) =>
  rpc(db, user, 'create_finance_profile', {
    name,
    account: { accountName: 'Main', accountType: 'savings', currentBalance, includeInTotal: true },
  })

before(async () => {
  db = await createTestDb()
  a = await setup(USER_A, 'User A', 1000)
  b = await setup(USER_B, 'User B', 5000)
  bank = (await select(USER_A, 'SELECT id FROM accounts'))[0].id
  cash = (await rpc(db, USER_A, 'create_finance_account', { accountName: 'Cash', accountType: 'cash', currentBalance: 50 })).id
})
after(() => db.close())

test('setup.sql matches the migrations', () => {
  assert.equal(fs.readFileSync(new URL('../supabase/setup.sql', import.meta.url), 'utf8'), buildSetupSql())
})

test('first-time setup creates the profile, categories, and account', async () => {
  assert.equal(a.name, 'User A')
  assert.ok(!('password_hash' in a))
  assert.equal(await balance(bank), 1000)
  const rows = await select(USER_A, 'SELECT c.*, g.name AS g FROM categories c JOIN category_groups g ON g.id = c.group_id')
  assert.equal(rows.filter((r) => r.type === 'income').length, 11)
  assert.ok(rows.filter((r) => r.type === 'expense').length > 30)
  assert.ok(rows.every((r) => r.g === r.group_name && r.is_system))
})

test('running setup again changes nothing', async () => {
  const before = await select(USER_A, 'SELECT (SELECT count(*) FROM accounts) a, (SELECT count(*) FROM categories) c')
  const again = await setup(USER_A, 'Someone else', 9)
  assert.equal(again.id, a.id)
  assert.equal(again.name, 'User A')
  assert.deepEqual(await select(USER_A, 'SELECT (SELECT count(*) FROM accounts) a, (SELECT count(*) FROM categories) c'), before)
})

test('failed setup leaves nothing behind', async () => {
  const id = '00000000-0000-4000-8000-00000000000c'
  await db.query('INSERT INTO auth.users VALUES ($1)', [id])
  await assert.rejects(setup(id, 'User C', -5), /zero or positive/)
  assert.equal((await db.query('SELECT 1 FROM users WHERE supabase_user_id = $1', [id])).rows.length, 0)
})

test('setup requires a signed-in user', async () => {
  await assert.rejects(setup(null, 'Nobody', 1), /Not authenticated/)
  await assert.rejects(
    asUser(db, USER_A, (tx) => tx.query(`SELECT create_finance_profile('{}')`), 'anon'),
    /permission denied/,
  )
})

test('balances follow transactions through create, edit, and delete', async () => {
  const income = await rpc(db, USER_A, 'create_finance_transaction', {
    type: 'income', amount: 200.1, date: '2026-01-05', accountId: bank, categoryId: await category('income'),
  })
  assert.equal(await balance(bank), 1200.1)
  const expense = await rpc(db, USER_A, 'create_finance_transaction', {
    type: 'expense', amount: 0.2, date: '2026-01-06', accountId: bank, categoryId: await category('expense'),
  })
  assert.equal(await balance(bank), 1199.9)
  await rpc(db, USER_A, 'update_finance_transaction', {
    id: expense.id, type: 'expense', amount: 100, date: '2026-01-06', accountId: bank, categoryId: await category('expense'),
  })
  assert.equal(await balance(bank), 1100.1)
  const transfer = await rpc(db, USER_A, 'create_finance_transaction', {
    type: 'transfer', amount: 100, date: '2026-01-07', sourceAccountId: bank, destinationAccountId: cash,
  })
  assert.equal(await balance(bank), 1000.1)
  assert.equal(await balance(cash), 150)
  for (const tx of [transfer, expense, income]) await rpc(db, USER_A, 'delete_finance_transaction', { id: tx.id })
  assert.equal(await balance(bank), 1000)
  assert.equal(await balance(cash), 50)
})

test('the other write functions work', async () => {
  const budget = await rpc(db, USER_A, 'upsert_finance_budget', {
    categoryId: await category('expense'), monthlyLimit: 500, warningThreshold: 80, thresholdEnabled: true, month: 1, year: 2026,
  })
  assert.equal(Number(budget.monthly_limit), 500)
  const changed = await rpc(db, USER_A, 'upsert_finance_budget', { categoryId: budget.category_id, monthlyLimit: 600, month: 1, year: 2026 })
  assert.equal(changed.id, budget.id)
  assert.equal(Number(changed.monthly_limit), 600)
  const copy = await rpc(db, USER_A, 'copy_finance_budgets', { sourceMonth: 1, sourceYear: 2026, targetMonth: 2, targetYear: 2026 })
  assert.equal(copy.copied, 1)
  const goal = await rpc(db, USER_A, 'write_finance_goal', { action: 'create', name: 'Trip', targetAmount: 1000 })
  await rpc(db, USER_A, 'write_finance_allocation', { action: 'create', goalId: goal.id, accountId: bank, allocatedAmount: 100 })
  const rent = await rpc(db, USER_A, 'write_finance_obligation', { action: 'create', name: 'Rent', amount: 10, dueDate: '2026-02-01', frequency: 'rent' })
  const edited = await rpc(db, USER_A, 'write_finance_obligation', { action: 'update', id: rent.id, amount: 20 })
  assert.equal(Number(edited.amount), 20)
  assert.equal(edited.frequency, 'rent')
  await rpc(db, USER_A, 'save_finance_preferences', {
    preferences: {
      preferred_currency: 'INR',
      default_account_id: 'account-id',
      hide_balances_on_open: 'true',
    },
  })
  const fd = await rpc(db, USER_A, 'create_finance_account', {
    accountName: 'FD', accountType: 'fd', currentBalance: 300,
    investmentDetails: { detailType: 'fd', linkedBankAccountId: bank, metadata: { principalAmount: 300, fdStartDate: '2026-01-01' } },
  })
  assert.equal(await balance(bank), 700)
  assert.equal(await balance(fd.id), 300)
  const gold = await rpc(db, USER_A, 'create_investment_transaction', {
    sourceAccountId: bank, investmentAccountType: 'gold', investmentName: 'Gold', amount: 100, date: '2026-01-02',
  })
  assert.equal(await balance(bank), 600)
  assert.equal(await balance(gold.investmentAccountId), 100)
  await rpc(db, USER_A, 'delete_finance_transaction', { id: gold.transactionId })
  assert.equal(await balance(bank), 700)
  await rpc(db, USER_A, 'reconcile_finance_account', { accountId: cash, actualBalance: 40, reason: 'count' })
  assert.equal(await balance(cash), 40)
})

test('fixed deposits mature and settle, and goals complete', async () => {
  const start = await balance(bank)
  const fd = await rpc(db, USER_A, 'create_finance_account', {
    accountName: 'Old FD', accountType: 'fd', currentBalance: 100,
    investmentDetails: {
      detailType: 'fd', linkedBankAccountId: bank,
      metadata: { principalAmount: 100, fdStartDate: '2024-01-01', fdMaturityDate: '2025-01-01', maturityAmount: 110 },
    },
  })
  await rpc(db, USER_A, 'mark_investment_matured', { accountId: fd.id })
  await rpc(db, USER_A, 'settle_matured_investment', { accountId: fd.id, destinationAccountId: bank })
  assert.equal(await balance(bank), start + 10)
  const goal = await rpc(db, USER_A, 'write_finance_goal', { action: 'create', name: 'Small', targetAmount: 50 })
  await rpc(db, USER_A, 'write_finance_allocation', { action: 'create', goalId: goal.id, accountId: bank, allocatedAmount: 50 })
  assert.equal((await rpc(db, USER_A, 'write_finance_goal', { action: 'complete', id: goal.id })).status, 'completed')
  assert.equal((await rpc(db, USER_A, 'write_finance_goal', { action: 'archive', id: goal.id })).status, 'archived')
})

test('categories, account edits, and opening balances can be changed', async () => {
  const group = await rpc(db, USER_A, 'write_finance_category', { action: 'create_group', type: 'expense', name: 'Pets' })
  const cat = await rpc(db, USER_A, 'write_finance_category', { action: 'create_category', type: 'expense', groupId: group.id, name: 'Vet' })
  assert.equal((await rpc(db, USER_A, 'write_finance_category', { action: 'rename_category', categoryId: cat.id, name: 'Vet bills' })).name, 'Vet bills')
  assert.equal((await rpc(db, USER_A, 'update_finance_account', { id: cash, accountName: 'Pocket' })).account_name, 'Pocket')
  assert.equal(Number((await rpc(db, USER_A, 'update_opening_balance', { id: cash, openingBalance: 5 })).opening_balance), 5)
})

test('one user cannot read or change another user\'s data', async () => {
  for (const table of TABLES.filter((t) => t !== 'users')) {
    const rows = await select(USER_B, `SELECT user_id FROM ${table}`)
    assert.ok(rows.every((r) => r.user_id === b.id), table)
  }
  assert.deepEqual((await select(USER_B, 'SELECT id FROM users')).map((r) => r.id), [b.id])
  assert.equal((await select(USER_B, 'UPDATE accounts SET current_balance = 0 WHERE id = $1 RETURNING id', [bank])).length, 0)
  assert.equal((await select(USER_B, 'DELETE FROM users WHERE id = $1 RETURNING id', [a.id])).length, 0)
  const before = await balance(bank)
  assert.equal(await rpc(db, USER_B, 'delete_finance_account', { id: bank }), false)
  assert.equal(await balance(bank), before)
  await assert.rejects(rpc(db, USER_B, 'create_finance_account', { userId: a.id, accountName: 'X' }), /not available/)
  await assert.rejects(select(USER_B, `INSERT INTO categories (user_id, name, type) VALUES ($1, 'X', 'income')`, [a.id]), /row-level security/)
})

test('row level security is on for every table', async () => {
  const { rows } = await db.query(`SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND relrowsecurity`)
  assert.deepEqual(rows.map((r) => r.relname).sort(), [...TABLES].sort())
})

test('deleting a profile removes all of its data and nobody else\'s', async () => {
  assert.equal((await select(USER_A, 'DELETE FROM users WHERE id = $1 RETURNING id', [a.id])).length, 1)
  for (const table of TABLES.filter((t) => t !== 'users')) {
    const { rows } = await db.query(`SELECT count(*)::int AS n FROM ${table} WHERE user_id = $1`, [a.id])
    assert.equal(rows[0].n, 0, table)
  }
  assert.equal((await select(USER_B, 'SELECT id FROM accounts')).length, 1)
})
