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
  createGoal as createGoalApi,
  deleteGoal as deleteGoalApi,
  fetchGoalSummaries,
  updateGoal as updateGoalApi,
  createGoalAllocation as createGoalAllocationApi,
  updateGoalAllocation as updateGoalAllocationApi,
  deleteGoalAllocation as deleteGoalAllocationApi,
  completeGoal as completeGoalApi,
  archiveGoal as archiveGoalApi,
} from '../services/goalApi'

const GoalContext = createContext(null)

export function GoalProvider({ children }) {
  const { currentUser } = useCurrentUser()
  const { notifyDataChanged } = useDataRefresh()
  const userId = currentUser?.id

  const [summaries, setSummaries] = useState([])
  const [loading, setLoading] = useState(false)

  const refreshGoals = useCallback(async () => {
    if (!userId) {
      setSummaries([])
      return
    }
    setLoading(true)
    try {
      const list = await fetchGoalSummaries(userId)
      setSummaries(list)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load on user change
    refreshGoals()
  }, [refreshGoals])

  const createGoal = useCallback(
    async (payload) => {
      if (!userId) return null
      const goal = await createGoalApi({ ...payload, userId })
      setSummaries((prev) => [...prev, goal])
      notifyDataChanged()
      return goal
    },
    [userId, notifyDataChanged],
  )

  const updateGoal = useCallback(
    async (goalId, updates) => {
      if (!userId) return null
      const goal = await updateGoalApi(goalId, userId, updates)
      setSummaries((prev) => prev.map((g) => (g.id === goalId ? goal : g)))
      notifyDataChanged()
      return goal
    },
    [userId, notifyDataChanged],
  )

  const deleteGoal = useCallback(
    async (goalId) => {
      if (!userId) return
      await deleteGoalApi(goalId, userId)
      setSummaries((prev) => prev.filter((g) => g.id !== goalId))
      notifyDataChanged()
    },
    [userId, notifyDataChanged],
  )

  const createAllocation = useCallback(
    async (payload) => {
      if (!userId) return null
      const allocation = await createGoalAllocationApi({ ...payload, userId })
      await refreshGoals()
      notifyDataChanged()
      return allocation
    },
    [userId, refreshGoals, notifyDataChanged],
  )

  const updateAllocation = useCallback(
    async (allocationId, updates) => {
      if (!userId) return null
      const allocation = await updateGoalAllocationApi(
        allocationId,
        userId,
        updates,
      )
      await refreshGoals()
      notifyDataChanged()
      return allocation
    },
    [userId, refreshGoals, notifyDataChanged],
  )

  const deleteAllocation = useCallback(
    async (allocationId) => {
      if (!userId) return
      await deleteGoalAllocationApi(allocationId, userId)
      await refreshGoals()
      notifyDataChanged()
    },
    [userId, refreshGoals, notifyDataChanged],
  )

  const completeGoal = useCallback(
    async (goalId) => {
      if (!userId) return null
      const goal = await completeGoalApi(goalId, userId)
      await refreshGoals()
      notifyDataChanged()
      return goal
    },
    [userId, refreshGoals, notifyDataChanged],
  )

  const archiveGoal = useCallback(
    async (goalId) => {
      if (!userId) return null
      const goal = await archiveGoalApi(goalId, userId)
      await refreshGoals()
      notifyDataChanged()
      return goal
    },
    [userId, refreshGoals, notifyDataChanged],
  )

  const value = useMemo(
    () => ({
      summaries,
      loading,
      refreshGoals,
      createGoal,
      updateGoal,
      deleteGoal,
      completeGoal,
      archiveGoal,
      createAllocation,
      updateAllocation,
      deleteAllocation,
    }),
    [
      summaries,
      loading,
      refreshGoals,
      createGoal,
      updateGoal,
      deleteGoal,
      completeGoal,
      archiveGoal,
      createAllocation,
      updateAllocation,
      deleteAllocation,
    ],
  )

  return <GoalContext.Provider value={value}>{children}</GoalContext.Provider>
}

export function useGoals() {
  const ctx = useContext(GoalContext)
  if (!ctx) {
    throw new Error('useGoals must be used inside GoalProvider')
  }
  return ctx
}
