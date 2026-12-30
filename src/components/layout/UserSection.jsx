import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import UserAvatar from '../users/UserAvatar'
import { useAuth } from '../../context/AuthContext'
import { useCurrentUser } from '../../context/CurrentUserContext'
import { useSettings } from '../../context/SettingsContext'

/** @param {{ compact?: boolean }} props - compact: avatar only in the tablet sidebar */
export default function UserSection({ compact = false }) {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { currentUser, logout } = useCurrentUser()
  const { preferences } = useSettings()
  const [busy, setBusy] = useState(false)

  if (!currentUser) return null

  const displayName =
    currentUser.name || user?.user_metadata?.full_name || user?.email
  const subtitle = user?.email ?? 'Signed in with Google'

  const handleSignOut = async () => {
    setBusy(true)
    try {
      await logout()
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      console.error('Sign out failed', err)
    } finally {
      setBusy(false)
    }
  }

  const hideOnTablet = compact ? 'max-xl:hidden' : ''

  return (
    <div
      className={`flex shrink-0 items-center gap-3 border-t border-outline-variant p-4 ${
        compact ? 'max-xl:flex-col max-xl:px-2' : ''
      }`}
    >
      <UserAvatar
        name={displayName}
        size='sm'
        colorId={preferences?.avatarColor}
      />
      <div className={`min-w-0 flex-1 ${hideOnTablet}`}>
        <p className='truncate text-sm font-semibold text-on-surface'>
          {displayName}
        </p>
        <p className='truncate text-xs text-on-surface-variant'>{subtitle}</p>
      </div>
      <button
        type='button'
        aria-label='Sign out'
        title='Sign out'
        onClick={handleSignOut}
        disabled={busy}
        className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50'
      >
        <LogOut className='h-[18px] w-[18px]' aria-hidden />
      </button>
    </div>
  )
}
