import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, Plus, X } from 'lucide-react'
import UserSection from './UserSection'
import { NAV_ITEMS } from './navItems'

const BAR_PATHS = ['/', '/transactions', '/budgets']
const barItem = (path) => NAV_ITEMS.find((item) => item.to === path)
const MORE_ITEMS = NAV_ITEMS.filter((item) => !BAR_PATHS.includes(item.to))

const tabClass = (active) =>
  `flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
    active ? 'text-primary' : 'text-on-surface-variant'
  }`

function Tab({ item: { to, label, icon: Icon } }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) => tabClass(isActive)}
    >
      <Icon className='h-5 w-5' aria-hidden />
      {label}
    </NavLink>
  )
}

/** Phone navigation: bottom bar, with the remaining pages in a "More" sheet. */
export default function MobileNav() {
  const { pathname } = useLocation()
  const sheetRef = useRef(null)
  const [open, setOpen] = useState(false)
  const moreActive = MORE_ITEMS.some((item) => pathname.startsWith(item.to))

  // A native modal dialog handles focus, Escape and the page behind it.
  useEffect(() => {
    const sheet = sheetRef.current
    if (open && !sheet.open) sheet.showModal()
    if (!open && sheet.open) sheet.close()
  }, [open])

  const close = () => setOpen(false)

  return (
    <>
      <nav
        aria-label='Main'
        className='shrink-0 border-t border-outline-variant bg-surface-container-lowest pb-[env(safe-area-inset-bottom)] md:hidden'
      >
        <div className='grid h-16 grid-cols-5 items-center'>
          <Tab item={barItem('/')} />
          <Tab item={barItem('/transactions')} />
          <Link
            to='/transactions?new=expense'
            aria-label='Add transaction'
            className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background'
          >
            <Plus className='h-6 w-6' aria-hidden />
          </Link>
          <Tab item={barItem('/budgets')} />
          <button
            type='button'
            aria-haspopup='dialog'
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className={tabClass(moreActive)}
          >
            <Menu className='h-5 w-5' aria-hidden />
            More
          </button>
        </div>
      </nav>

      <dialog
        ref={sheetRef}
        aria-label='More pages'
        onClose={close}
        onClick={(e) => {
          if (e.target === sheetRef.current) close()
        }}
        className='mb-0 mt-auto w-full max-w-none rounded-t-3xl border-t border-outline bg-surface-container-lowest text-on-surface backdrop:bg-black/60'
      >
        <div className='px-4 pb-[env(safe-area-inset-bottom)] pt-4'>
          <div className='mb-2 flex items-center justify-between'>
            <h2 className='text-[17px] font-bold'>More</h2>
            <button
              type='button'
              aria-label='Close'
              onClick={close}
              className='flex h-11 w-11 items-center justify-center rounded-full text-on-surface-variant'
            >
              <X className='h-5 w-5' aria-hidden />
            </button>
          </div>
          <div className='grid grid-cols-2 gap-2'>
            {MORE_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={close}
                className={({ isActive }) =>
                  `flex h-12 items-center gap-3 rounded px-4 text-sm font-medium ${
                    isActive
                      ? 'kl-nav-active'
                      : 'bg-surface-container text-on-surface'
                  }`
                }
              >
                <Icon className='h-[18px] w-[18px]' aria-hidden />
                {label}
              </NavLink>
            ))}
          </div>
          <div className='-mx-4 mt-4'>
            <UserSection />
          </div>
        </div>
      </dialog>
    </>
  )
}
