import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import MobileNav from '../components/layout/MobileNav'
import { useDefaultLandingRedirect } from '../hooks/useDefaultLandingRedirect'

/**
 * Main shell: sidebar (bottom bar on phones) + scrollable content.
 */
export default function AppLayout() {
  useDefaultLandingRedirect()

  return (
    <div className='flex h-dvh flex-col overflow-hidden bg-background md:flex-row'>
      <Sidebar />

      <main className='min-h-0 min-w-0 flex-1 overflow-y-auto'>
        <div className='mx-auto max-w-[1440px] p-4 md:p-6 xl:p-8'>
          <Outlet />
        </div>
      </main>

      <MobileNav />
    </div>
  )
}
