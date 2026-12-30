import { LANDING_PAGES } from '../data/preferences/defaults.js'

export function resolveLandingPath(defaultLandingPage) {
  const match = LANDING_PAGES.find((page) => page.value === defaultLandingPage)
  return match?.path ?? '/'
}
