/**
 * Static category labels (aligned with default seed in migration 008).
 * Transaction UI loads live categories via CategoryContext.
 */
export { INCOME_CATEGORIES } from './incomeCategories.js'
export { EXPENSE_CATEGORIES } from './expenseCategories.js'

/** Transaction types that use CategoryContext-backed category pickers */
export const ACTIVE_TRANSACTION_TYPES = ['income', 'expense']
