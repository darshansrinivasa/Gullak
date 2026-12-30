/* eslint-disable react-refresh/only-export-components -- context exports Provider + hook */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import {
  deleteUser as deleteUserApi,
  updateUser as updateUserApi,
} from '../services/userApi'
import { clearFinanceSnapshot } from '../platform/web/financeReads.js'

const CurrentUserContext = createContext(null)

/** Holds the finance profile of the signed-in Google account. */
export function CurrentUserProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)

  const adoptProfile = useCallback((profile) => {
    setCurrentUser(profile ?? null)
  }, [])

  const logout = useCallback(async () => {
    setCurrentUser(null)
    clearFinanceSnapshot()
  }, [])

  const updateUser = useCallback(async (userId, updates) => {
    const updated = await updateUserApi(userId, updates)
    setCurrentUser(updated)
    return updated
  }, [])

  const deleteProfile = useCallback(async (userId) => {
    await deleteUserApi(userId)
    clearFinanceSnapshot()
  }, [])

  const value = useMemo(
    () => ({
      currentUser,
      activeUserId: currentUser?.id ?? null,
      adoptProfile,
      logout,
      updateUser,
      deleteProfile,
    }),
    [currentUser, adoptProfile, logout, updateUser, deleteProfile],
  )

  return (
    <CurrentUserContext.Provider value={value}>
      {children}
    </CurrentUserContext.Provider>
  )
}

export function useCurrentUser() {
  const ctx = useContext(CurrentUserContext)
  if (!ctx) {
    throw new Error('useCurrentUser must be used inside CurrentUserProvider')
  }
  return ctx
}
