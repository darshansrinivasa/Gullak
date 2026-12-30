import { useEffect, useState } from 'react'

function readInitial(key, initialValue) {
  const fallback =
    typeof initialValue === 'function' ? initialValue() : initialValue
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (raw == null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

/**
 * Like useState, but persisted to localStorage under `key`.
 * Browser only: relies on window.localStorage.
 *
 * @template T
 * @param {string} key
 * @param {T | (() => T)} initialValue
 * @returns {[T, import('react').Dispatch<import('react').SetStateAction<T>>]}
 */
export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => readInitial(key, initialValue))

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Ignore quota / serialization errors — persistence is best-effort.
    }
  }, [key, value])

  return [value, setValue]
}
