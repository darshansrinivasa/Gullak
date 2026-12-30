import {
  ArrowLeftRight,
  CalendarClock,
  ChartColumn,
  ChartPie,
  Landmark,
  LayoutDashboard,
  Settings,
  Target,
  TrendingUp,
} from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/accounts', label: 'Accounts', icon: Landmark },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/obligations', label: 'Obligations', icon: CalendarClock },
  { to: '/investments', label: 'Investments', icon: TrendingUp },
  { to: '/budgets', label: 'Budgets', icon: ChartPie },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/reports', label: 'Reports', icon: ChartColumn },
  { to: '/settings', label: 'Settings', icon: Settings },
]
