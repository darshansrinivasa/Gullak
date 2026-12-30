/**
 * High-resolution startup timeline logging (development / diagnostics only).
 * Disabled in production builds.
 */

const originMs = globalThis.performance?.now?.() ?? Date.now()

/** @type {boolean | null} */
let explicitEnabled = null

/**
 * @param {boolean} enabled
 */
export function setStartupLoggingEnabled(enabled) {
  explicitEnabled = enabled
}

function isStartupLoggingEnabled() {
  if (explicitEnabled !== null) return explicitEnabled
  try {
    if (import.meta.env?.DEV) return true
  } catch {
    // Not running under Vite
  }
  return false
}

function formatElapsed(ms) {
  const seconds = ms / 1000
  if (seconds < 100) {
    return `${seconds.toFixed(3).padStart(6, '0')}s`
  }
  return `${seconds.toFixed(3)}s`
}

function formatDetails(details) {
  if (details == null) return ''
  if (typeof details === 'string') return ` — ${details}`
  try {
    return ` — ${JSON.stringify(details)}`
  } catch {
    return ` — ${String(details)}`
  }
}

/**
 * @param {string} message
 * @param {unknown} [details]
 */
export function startupLog(message, details) {
  if (!isStartupLoggingEnabled()) return
  const elapsed = formatElapsed(globalThis.performance.now() - originMs)
  console.log(`[STARTUP][${elapsed}] ${message}${formatDetails(details)}`)
}

const activeTimers = new Map()

/**
 * @param {string} label
 */
export function startupTimeStart(label) {
  if (!isStartupLoggingEnabled()) return
  activeTimers.set(label, globalThis.performance.now())
  console.time(`[STARTUP] ${label}`)
}

/**
 * @param {string} label
 * @param {unknown} [details]
 */
export function startupTimeEnd(label, details) {
  if (!isStartupLoggingEnabled()) return
  const start = activeTimers.get(label)
  if (start == null) return

  const stepMs = globalThis.performance.now() - start
  activeTimers.delete(label)
  const elapsed = formatElapsed(globalThis.performance.now() - originMs)
  const step = formatElapsed(stepMs)
  const suffix = details != null ? formatDetails(details) : ''
  console.log(`[STARTUP][${elapsed}] ${label} completed (${step} step)${suffix}`)
  console.timeEnd(`[STARTUP] ${label}`)
}
