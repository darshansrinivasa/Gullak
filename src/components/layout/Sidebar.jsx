import { NavLink } from 'react-router-dom'
import GullakIcon from '../ui/GullakIcon'
import UserSection from './UserSection'
import { NAV_ITEMS } from './navItems'

/** Full sidebar on desktop, icons only on tablets, hidden on phones (see MobileNav). */
export default function Sidebar() {
  return (
    <aside className='hidden h-dvh w-[72px] shrink-0 flex-col border-r border-outline-variant bg-background md:flex xl:w-60'>
      <div className='flex h-[72px] shrink-0 items-center gap-3 px-4 max-xl:justify-center xl:px-6'>
        <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container'>
          <GullakIcon className='h-[22px] w-[22px]' />
        </span>
        <span className='text-[17px] font-bold tracking-tight text-on-surface max-xl:hidden'>
          Gullak
        </span>
      </div>

      <nav
        aria-label='Main'
        className='flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-2 xl:px-4'
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={label}
            className={({ isActive }) =>
              `flex h-10 shrink-0 items-center gap-4 rounded px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-xl:justify-center max-xl:px-0 ${
                isActive ? 'kl-nav-active' : 'kl-nav-item'
              }`
            }
          >
            <Icon className='h-[18px] w-[18px] shrink-0' aria-hidden />
            <span className='max-xl:sr-only'>{label}</span>
          </NavLink>
        ))}
      </nav>

      <UserSection compact />
    </aside>
  )
}
