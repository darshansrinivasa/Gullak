import dayjs from 'dayjs'
import { isAccountMovementType } from '../../../utils/accountMovement'
import {
  getIncomeExpenseAccounts,
  getMovementDestinationAccounts,
  getMovementSourceAccounts,
} from '../../../utils/transactionAccountSelection'

export function createEmptyForm({ defaultTransactionDateToday = true } = {}) {
  return {
    amount: '',
    type: '',
    groupId: '',
    categoryId: '',
    note: '',
    date: defaultTransactionDateToday ? dayjs().format('YYYY-MM-DD') : '',
    accountId: '',
    sourceAccountId: '',
    destinationAccountId: '',
    investmentAccountType: '',
    investmentName: '',
    goalId: '',
  }
}

export function defaultMovementAccounts(type, accounts) {
  const sources = getMovementSourceAccounts(type, accounts)
  const destinations = getMovementDestinationAccounts(type, accounts)
  const sourceId = sources[0]?.id ?? ''
  const destinationId =
    destinations.find((a) => a.id !== sourceId)?.id ?? destinations[0]?.id ?? ''
  return { sourceId, destinationId }
}

export function defaultGroupAndCategoryForType(
  type,
  incomeCategories,
  expenseCategories,
) {
  const list = type === 'income' ? incomeCategories : expenseCategories
  const first = list[0]
  return {
    groupId: first?.groupId ?? '',
    categoryId: first?.id ?? '',
  }
}

function resolveEditingCategoryId(
  editing,
  incomeCategories,
  expenseCategories,
) {
  if (!editing || isAccountMovementType(editing.type)) return ''
  if (editing.categoryId) return editing.categoryId
  const list = editing.type === 'income' ? incomeCategories : expenseCategories
  return list.find((c) => c.name === editing.category)?.id ?? ''
}

function resolveEditingGroupId(
  editing,
  categoryId,
  incomeCategories,
  expenseCategories,
) {
  if (!editing || isAccountMovementType(editing.type)) return ''
  const list = editing.type === 'income' ? incomeCategories : expenseCategories
  const found = list.find((c) => c.id === categoryId)
  return found?.groupId ?? ''
}

export function buildInitialForm(
  accounts,
  editing,
  incomeCategories,
  expenseCategories,
  { defaultTransactionDateToday = true } = {},
) {
  const operational = getIncomeExpenseAccounts(accounts)
  const defaultAccountId = operational[0]?.id ?? ''
  const { sourceId, destinationId } = defaultMovementAccounts(
    'transfer',
    accounts,
  )

  if (editing) {
    if (isAccountMovementType(editing.type)) {
      return {
        amount: String(editing.amount),
        type: editing.type,
        groupId: '',
        categoryId: '',
        note: editing.note || '',
        date: dayjs(editing.date).format('YYYY-MM-DD'),
        accountId: '',
        sourceAccountId: editing.sourceAccountId || sourceId,
        destinationAccountId: editing.destinationAccountId || destinationId,
        investmentAccountType: '',
        investmentName: '',
        goalId: '',
      }
    }

    const type = editing.type
    const categoryId = resolveEditingCategoryId(
      editing,
      incomeCategories,
      expenseCategories,
    )
    const groupId = resolveEditingGroupId(
      editing,
      categoryId,
      incomeCategories,
      expenseCategories,
    )

    return {
      amount: String(editing.amount),
      type,
      groupId,
      categoryId,
      note: editing.note || '',
      date: dayjs(editing.date).format('YYYY-MM-DD'),
      accountId: editing.accountId || defaultAccountId,
      sourceAccountId: '',
      destinationAccountId: '',
      investmentAccountType: '',
      investmentName: '',
      goalId: '',
    }
  }

  return {
    ...createEmptyForm({ defaultTransactionDateToday }),
    accountId: defaultAccountId,
    sourceAccountId: sourceId,
    destinationAccountId: destinationId,
  }
}
