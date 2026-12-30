import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  fetchCategoriesByUserId,
  fetchCategoryGroupsByUserId,
} from '../services/categoryApi'
import { useCurrentUser } from './CurrentUserContext'

const CategoryContext = createContext(null)

export function CategoryProvider({ children }) {
  const { currentUser } = useCurrentUser()
  const userId = currentUser?.id
  // Includes hidden ones, which only the Categories page shows.
  const [allCategories, setAllCategories] = useState([])
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const refreshCategories = useCallback(async () => {
    if (!userId) {
      setAllCategories([])
      setGroups([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [cats, grps] = await Promise.all([
        fetchCategoriesByUserId(userId, { activeOnly: false }),
        fetchCategoryGroupsByUserId(userId, { activeOnly: true }),
      ])
      setAllCategories(cats)
      setGroups(grps)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load categories')
      setAllCategories([])
      setGroups([])
    } finally {
      setLoading(false)
    }
  }, [userId])

  /* eslint-disable react-hooks/set-state-in-effect -- same fetch pattern as other providers */
  useEffect(() => {
    refreshCategories()
  }, [refreshCategories])
  /* eslint-enable react-hooks/set-state-in-effect */

  const categories = useMemo(
    () => allCategories.filter((c) => c.isActive),
    [allCategories],
  )

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === 'income'),
    [categories],
  )

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories],
  )

  const incomeGroups = useMemo(
    () => groups.filter((g) => g.type === 'income'),
    [groups],
  )

  const expenseGroups = useMemo(
    () => groups.filter((g) => g.type === 'expense'),
    [groups],
  )

  const categoriesByGroupId = useMemo(() => {
    const map = new Map()
    for (const c of categories) {
      const gid = c.groupId || ''
      const list = map.get(gid) ?? []
      list.push(c)
      map.set(gid, list)
    }
    for (const [gid, list] of map.entries()) {
      list.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
      map.set(gid, list)
    }
    return map
  }, [categories])

  const value = useMemo(
    () => ({
      allCategories,
      categories,
      groups,
      incomeCategories,
      expenseCategories,
      incomeGroups,
      expenseGroups,
      categoriesByGroupId,
      loading,
      error,
      refreshCategories,
    }),
    [
      allCategories,
      categories,
      groups,
      incomeCategories,
      expenseCategories,
      incomeGroups,
      expenseGroups,
      categoriesByGroupId,
      loading,
      error,
      refreshCategories,
    ],
  )

  return (
    <CategoryContext.Provider value={value}>
      {children}
    </CategoryContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components -- context consumer
export function useCategories() {
  const ctx = useContext(CategoryContext)
  if (!ctx) {
    throw new Error('useCategories must be used inside CategoryProvider')
  }
  return ctx
}
