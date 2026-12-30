/* eslint-disable react-refresh/only-export-components -- context exports Provider + hook */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  createTransaction as createTransactionApi,
  deleteTransaction as deleteTransactionApi,
  fetchTransactionsByUserId,
  updateTransaction as updateTransactionApi,
} from '../services/transactionApi'
import { useCurrentUser } from './CurrentUserContext'
import { useAccounts } from './AccountContext'
import { useDataRefresh } from './DataRefreshContext'
import { sortTransactionsByDateDesc } from '../utils/transactionSort'
import { publishFinanceQueryError } from '../platform/web/queryErrors.js'

const TransactionContext = createContext(null)

export function TransactionProvider({ children }) {
  const { currentUser } = useCurrentUser()
  const { refreshAccountSummaries } = useAccounts()
  const { notifyDataChanged } = useDataRefresh()
  const userId = currentUser?.id

  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)

  const refreshTransactions = useCallback(async () => {
    if (!userId) {
      setTransactions([])
      return
    }

    setLoading(true)
    try {
      const list = await fetchTransactionsByUserId(userId)
      setTransactions(sortTransactionsByDateDesc(list))
    } catch (err) {
      publishFinanceQueryError(err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load on user change
    refreshTransactions()
  }, [refreshTransactions])

  const addTransaction = useCallback(
    async (transaction) => {
      if (!userId) return null

      const created = await createTransactionApi({
        userId,
        accountId: transaction.accountId,
        sourceAccountId: transaction.sourceAccountId,
        destinationAccountId: transaction.destinationAccountId,
        type: transaction.type,
        categoryId: transaction.categoryId,
        amount: transaction.amount,
        note: transaction.note,
        date: transaction.date,
      })

      setTransactions((prev) => sortTransactionsByDateDesc([created, ...prev]))
      await refreshAccountSummaries()
      notifyDataChanged()
      return created
    },
    [userId, refreshAccountSummaries, notifyDataChanged],
  )

  const updateTransaction = useCallback(
    async (id, updates) => {
      const updated = await updateTransactionApi(id, {
        accountId: updates.accountId,
        sourceAccountId: updates.sourceAccountId,
        destinationAccountId: updates.destinationAccountId,
        type: updates.type,
        categoryId: updates.categoryId,
        amount: updates.amount,
        note: updates.note,
        date: updates.date,
      })

      setTransactions((prev) =>
        sortTransactionsByDateDesc(
          prev.map((tx) => (tx.id === id ? updated : tx)),
        ),
      )
      await refreshAccountSummaries()
      notifyDataChanged()
      return updated
    },
    [refreshAccountSummaries, notifyDataChanged],
  )

  const deleteTransaction = useCallback(
    async (id) => {
      await deleteTransactionApi(id)
      setTransactions((prev) => prev.filter((tx) => tx.id !== id))
      await refreshAccountSummaries()
      notifyDataChanged()
    },
    [refreshAccountSummaries, notifyDataChanged],
  )

  const value = useMemo(
    () => ({
      transactions,
      loading,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      refreshTransactions,
    }),
    [
      transactions,
      loading,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      refreshTransactions,
    ],
  )

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  )
}

export function useTransactions() {
  const ctx = useContext(TransactionContext)
  if (!ctx) {
    throw new Error('useTransactions must be used inside TransactionProvider')
  }
  return ctx
}
