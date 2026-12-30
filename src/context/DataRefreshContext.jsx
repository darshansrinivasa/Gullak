/* eslint-disable react-refresh/only-export-components -- context exports Provider + hook */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'

const DataRefreshContext = createContext(null)

/**
 * Coordinates reload of derived views (reports, net worth history) after mutations.
 * Context providers own entity lists; this bumps a revision consumed by analytics hooks.
 */
export function DataRefreshProvider({ children }) {
  const [revision, setRevision] = useState(0)

  const notifyDataChanged = useCallback(() => {
    setRevision((value) => value + 1)
  }, [])

  const value = useMemo(
    () => ({ revision, notifyDataChanged }),
    [revision, notifyDataChanged],
  )

  return (
    <DataRefreshContext.Provider value={value}>
      {children}
    </DataRefreshContext.Provider>
  )
}

export function useDataRefresh() {
  const ctx = useContext(DataRefreshContext)
  if (!ctx) {
    throw new Error('useDataRefresh must be used inside DataRefreshProvider')
  }
  return ctx
}
