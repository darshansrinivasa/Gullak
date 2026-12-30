import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSettings } from '../context/SettingsContext.jsx'
import { resolveLandingPath } from '../utils/landingPage.js'

/**
 * On first authenticated visit to `/`, redirect to the profile's default landing page.
 * Does not override when the user later navigates to Dashboard from the sidebar.
 */
export function useDefaultLandingRedirect() {
  const navigate = useNavigate()
  const location = useLocation()
  const { preferences, loading } = useSettings()
  const appliedRef = useRef(false)

  useEffect(() => {
    if (appliedRef.current || loading || !preferences) return
    if (location.pathname !== '/') return

    appliedRef.current = true
    const target = resolveLandingPath(preferences.defaultLandingPage)
    if (target !== '/') {
      navigate(target, { replace: true })
    }
  }, [loading, preferences, location.pathname, navigate])
}
