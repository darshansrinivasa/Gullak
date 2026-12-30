/* eslint-disable react-refresh/only-export-components -- context exports Provider + hook */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useCurrentUser } from './CurrentUserContext'
import { useDataRefresh } from './DataRefreshContext'
import {
  createObligation as createObligationApi,
  deleteObligation as deleteObligationApi,
  fetchObligationsByUserId,
  updateObligation as updateObligationApi,
} from '../services/obligationApi'

const ObligationContext = createContext(null)

export function ObligationProvider({ children }) {
  const { currentUser } = useCurrentUser()
  const { notifyDataChanged } = useDataRefresh()
  const userId = currentUser?.id

  const [obligations, setObligations] = useState([])
  const [loading, setLoading] = useState(false)

  const refreshObligations = useCallback(
    async (options) => {
      if (!userId) {
        setObligations([])
        return
      }
      setLoading(true)
      try {
        const list = await fetchObligationsByUserId(userId, options)
        setObligations(list)
      } finally {
        setLoading(false)
      }
    },
    [userId],
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load on user change
    refreshObligations({ includeInactive: true })
  }, [refreshObligations])

  const createObligation = useCallback(
    async (payload) => {
      if (!userId) return null
      const created = await createObligationApi({ ...payload, userId })
      await refreshObligations({ includeInactive: true })
      notifyDataChanged()
      return created
    },
    [userId, refreshObligations, notifyDataChanged],
  )

  const updateObligation = useCallback(
    async (obligationId, updates) => {
      if (!userId) return null
      const updated = await updateObligationApi(obligationId, userId, updates)
      await refreshObligations({ includeInactive: true })
      notifyDataChanged()
      return updated
    },
    [userId, refreshObligations, notifyDataChanged],
  )

  const deleteObligation = useCallback(
    async (obligationId) => {
      if (!userId) return
      await deleteObligationApi(obligationId, userId)
      await refreshObligations({ includeInactive: true })
      notifyDataChanged()
    },
    [userId, refreshObligations, notifyDataChanged],
  )

  const value = useMemo(
    () => ({
      obligations,
      loading,
      refreshObligations,
      createObligation,
      updateObligation,
      deleteObligation,
    }),
    [
      obligations,
      loading,
      refreshObligations,
      createObligation,
      updateObligation,
      deleteObligation,
    ],
  )

  return (
    <ObligationContext.Provider value={value}>
      {children}
    </ObligationContext.Provider>
  )
}

export function useObligations() {
  const ctx = useContext(ObligationContext)
  if (!ctx) {
    throw new Error('useObligations must be used inside ObligationProvider')
  }
  return ctx
}
