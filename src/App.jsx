import { Navigate, Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import AppLayout from './layouts/AppLayout'
import Dashboard from './pages/Dashboard'
import Accounts from './pages/Accounts'
import Transactions from './pages/Transactions'
import Investments from './pages/Investments'
import Goals from './pages/Goals'
import Budgets from './pages/Budgets'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Obligations from './pages/Obligations'
import Login from './pages/Login'
import WebProfileGate from './pages/WebProfileGate'
import WebDataGate from './platform/web/WebDataGate'
import { SettingsProvider } from './context/SettingsContext'
import {
  CurrentUserProvider,
  useCurrentUser,
} from './context/CurrentUserContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AccountProvider } from './context/AccountContext'
import { CategoryProvider } from './context/CategoryContext'
import { GoalProvider } from './context/GoalContext'
import { TransactionProvider } from './context/TransactionContext'
import { ObligationProvider } from './context/ObligationContext'
import { DataRefreshProvider } from './context/DataRefreshContext'
import { isSupabaseConfigured } from './lib/supabaseClient'

function LoadingScreen() {
  return (
    <div className='flex min-h-screen items-center justify-center bg-background'>
      <p className='text-sm text-on-surface-variant'>Loading…</p>
    </div>
  )
}

function SetupNeeded() {
  return (
    <div className='flex min-h-screen items-center justify-center bg-background px-4'>
      <div className='max-w-md text-center'>
        <h1 className='text-headline-page text-on-surface'>Almost there</h1>
        <p className='mt-3 text-body-md text-on-surface-variant'>
          This site is not connected to a database yet. Set VITE_SUPABASE_URL
          and VITE_SUPABASE_PUBLISHABLE_KEY, then restart or redeploy. The steps
          are in README.md.
        </p>
      </div>
    </div>
  )
}

function FinanceShell({ profile }) {
  const { adoptProfile, currentUser } = useCurrentUser()

  useEffect(() => {
    adoptProfile(profile)
  }, [profile, adoptProfile])

  if (currentUser?.id !== profile.id) return <LoadingScreen />

  return (
    <WebDataGate>
      <FinanceRoutes />
    </WebDataGate>
  )
}

function FinanceRoutes() {
  return (
    <DataRefreshProvider>
      <SettingsProvider>
        <AccountProvider>
          <GoalProvider>
            <CategoryProvider>
              <ObligationProvider>
                <TransactionProvider>
                  <Routes>
                    <Route element={<AppLayout />}>
                      <Route index element={<Dashboard />} />
                      <Route path='accounts' element={<Accounts />} />
                      <Route path='transactions' element={<Transactions />} />
                      <Route path='obligations' element={<Obligations />} />
                      <Route path='investments' element={<Investments />} />
                      <Route path='budgets' element={<Budgets />} />
                      <Route path='goals' element={<Goals />} />
                      <Route path='reports' element={<Reports />} />
                      <Route path='settings/*' element={<Settings />} />
                    </Route>
                    <Route path='*' element={<Navigate to='/' replace />} />
                  </Routes>
                </TransactionProvider>
              </ObligationProvider>
            </CategoryProvider>
          </GoalProvider>
        </AccountProvider>
      </SettingsProvider>
    </DataRefreshProvider>
  )
}

function AppRouter() {
  const { loading, isSupabaseAuthenticated } = useAuth()

  if (loading) return <LoadingScreen />

  if (!isSupabaseAuthenticated) {
    return (
      <Routes>
        <Route path='/login' element={<Login />} />
        <Route path='*' element={<Navigate to='/login' replace />} />
      </Routes>
    )
  }

  return (
    <WebProfileGate>
      {(profile) => <FinanceShell profile={profile} />}
    </WebProfileGate>
  )
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupNeeded />

  return (
    <AuthProvider>
      <CurrentUserProvider>
        <AppRouter />
      </CurrentUserProvider>
    </AuthProvider>
  )
}
