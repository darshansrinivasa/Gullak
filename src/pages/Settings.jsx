import { Link, Navigate, Route, Routes } from 'react-router-dom'
import Header from '../components/layout/Header'
import { DangerCard, DownloadCard } from '../components/settings/DataCards'
import PreferenceCards from '../components/settings/PreferenceCards'
import SettingsCard from '../components/settings/SettingsCard'
import { useCategories } from '../context/CategoryContext'
import Categories from './Categories'

const count = (n, type) => `${n} ${type} categor${n === 1 ? 'y' : 'ies'}`

function SettingsHome() {
  const { expenseCategories, incomeCategories } = useCategories()

  return (
    <>
      <Header
        title='Settings'
        description='Personal details, preferences and data'
      />
      <div className='space-y-4 md:space-y-6'>
        <PreferenceCards />
        <SettingsCard
          title='Categories'
          description={`${count(expenseCategories.length, 'expense')} and ${count(incomeCategories.length, 'income')}`}
          action={
            <Link
              to='/settings/categories'
              className='inline-flex h-11 items-center rounded-full border border-outline px-4 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10'
            >
              Manage categories
            </Link>
          }
        />
        <DownloadCard />
        <DangerCard />
      </div>
    </>
  )
}

export default function Settings() {
  return (
    <Routes>
      <Route index element={<SettingsHome />} />
      <Route path='categories' element={<Categories />} />
      <Route path='*' element={<Navigate to='/settings' replace />} />
    </Routes>
  )
}
