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
  createAccount as createAccountApi,
  deleteAccount as deleteAccountApi,
  fetchAccountsByUserId,
  fetchTotalBalance,
  fetchWealthSummary,
  updateAccount as updateAccountApi,
} from '../services/accountApi'
import {
  getAccountGroup,
  ACCOUNT_GROUPS,
  filterOperationalAccounts,
} from '@shared/runtime/accountClassification.js'
import { useCurrentUser } from './CurrentUserContext'
import { useDataRefresh } from './DataRefreshContext'
import {
  startupLog,
  startupTimeEnd,
  startupTimeStart,
} from '@shared/startupTiming.js'
import { publishFinanceQueryError } from '../platform/web/queryErrors.js'

const AccountContext = createContext(null)

const defaultWealthSummary = {
  cashAvailable: 0,
  totalInvestments: 0,
  stocksTotal: 0,
  fdTotal: 0,
  rdTotal: 0,
  netWorth: 0,
}

export function AccountProvider({ children }) {
  const { currentUser } = useCurrentUser()
  const { notifyDataChanged } = useDataRefresh()
  const userId = currentUser?.id

  const [accounts, setAccounts] = useState([])
  const [totalBalance, setTotalBalance] = useState(0)
  const [wealthSummary, setWealthSummary] = useState(defaultWealthSummary)
  const [loading, setLoading] = useState(false)

  const refreshAccounts = useCallback(async () => {
    if (!userId) {
      setAccounts([])
      setTotalBalance(0)
      setWealthSummary(defaultWealthSummary)
      return
    }

    startupLog('AccountContext refresh started', { userId })
    startupTimeStart('refreshAccounts')
    setLoading(true)
    try {
      const [list, total, wealth] = await Promise.all([
        fetchAccountsByUserId(userId),
        fetchTotalBalance(userId),
        fetchWealthSummary(userId),
      ])
      setAccounts(list)
      setTotalBalance(total)
      setWealthSummary(wealth)
      startupTimeEnd('refreshAccounts', {
        userId,
        accountCount: list.length,
      })
    } catch (err) {
      publishFinanceQueryError(err)
      startupTimeEnd('refreshAccounts', { userId, error: String(err) })
    } finally {
      setLoading(false)
    }
  }, [userId])

  const refreshAccountSummaries = useCallback(async () => {
    if (!userId) return
    const [list, total, wealth] = await Promise.all([
      fetchAccountsByUserId(userId),
      fetchTotalBalance(userId),
      fetchWealthSummary(userId),
    ])
    setAccounts(list)
    setTotalBalance(total)
    setWealthSummary(wealth)
  }, [userId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load on user change
    refreshAccounts()
  }, [refreshAccounts])

  const createAccount = useCallback(
    async (payload) => {
      if (!userId) return null
      const account = await createAccountApi({ ...payload, userId })
      setAccounts((prev) => [...prev, account])
      const [total, wealth] = await Promise.all([
        fetchTotalBalance(userId),
        fetchWealthSummary(userId),
      ])
      setTotalBalance(total)
      setWealthSummary(wealth)
      notifyDataChanged()
      return account
    },
    [userId, notifyDataChanged],
  )

  const updateAccount = useCallback(
    async (accountId, updates) => {
      const account = await updateAccountApi(accountId, updates)
      setAccounts((prev) => prev.map((a) => (a.id === accountId ? account : a)))
      const [total, wealth] = await Promise.all([
        fetchTotalBalance(userId),
        fetchWealthSummary(userId),
      ])
      setTotalBalance(total)
      setWealthSummary(wealth)
      notifyDataChanged()
      return account
    },
    [userId, notifyDataChanged],
  )

  const deleteAccount = useCallback(
    async (accountId) => {
      await deleteAccountApi(accountId)
      setAccounts((prev) => prev.filter((a) => a.id !== accountId))
      const [total, wealth] = await Promise.all([
        fetchTotalBalance(userId),
        fetchWealthSummary(userId),
      ])
      setTotalBalance(total)
      setWealthSummary(wealth)
      notifyDataChanged()
    },
    [userId, notifyDataChanged],
  )

  const includedAccounts = useMemo(
    () => accounts.filter((a) => a.includeInTotal),
    [accounts],
  )

  const liquidAccounts = useMemo(
    () =>
      accounts.filter(
        (a) => getAccountGroup(a.accountType) === ACCOUNT_GROUPS.LIQUID,
      ),
    [accounts],
  )

  const investmentAccounts = useMemo(
    () =>
      accounts.filter(
        (a) => getAccountGroup(a.accountType) === ACCOUNT_GROUPS.INVESTMENT,
      ),
    [accounts],
  )

  const creditCardAccounts = useMemo(
    () =>
      accounts.filter(
        (a) => getAccountGroup(a.accountType) === ACCOUNT_GROUPS.LIABILITY,
      ),
    [accounts],
  )

  const operationalAccounts = useMemo(
    () => filterOperationalAccounts(accounts),
    [accounts],
  )

  const value = useMemo(
    () => ({
      accounts,
      includedAccounts,
      liquidAccounts,
      investmentAccounts,
      creditCardAccounts,
      /** @deprecated Use operationalAccounts — same list (liquid + liability, no holdings) */
      cashAccounts: operationalAccounts,
      operationalAccounts,
      totalBalance,
      wealthSummary,
      loading,
      refreshAccounts,
      refreshAccountSummaries,
      createAccount,
      updateAccount,
      deleteAccount,
    }),
    [
      accounts,
      includedAccounts,
      liquidAccounts,
      investmentAccounts,
      creditCardAccounts,
      operationalAccounts,
      totalBalance,
      wealthSummary,
      loading,
      refreshAccounts,
      refreshAccountSummaries,
      createAccount,
      updateAccount,
      deleteAccount,
    ],
  )

  return (
    <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
  )
}

export function useAccounts() {
  const ctx = useContext(AccountContext)
  if (!ctx) {
    throw new Error('useAccounts must be used inside AccountProvider')
  }
  return ctx
}
