import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCurrentUser } from '../../context/CurrentUserContext.jsx'
import { buildDataExport } from '../../platform/web/exportData.js'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import DeleteProfileDialog from './DeleteProfileDialog'
import SettingsCard from './SettingsCard'

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function DownloadCard() {
  const [exporting, setExporting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleDownload = async () => {
    setExporting(true)
    setMessage('')
    setError('')
    try {
      const data = await buildDataExport()
      const filename = `gullak-backup-${dayjs().format('YYYY-MM-DD-HHmmss')}.json`
      downloadJson(filename, data)
      setMessage(
        `Downloaded ${data.tables.accounts.length} accounts and ${data.tables.transactions.length} transactions.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <SettingsCard
      title='Download my data'
      description='One file with everything in this app. It is not encrypted, so keep it somewhere private. The app cannot import it back yet.'
      action={
        <Button
          variant='secondary'
          onClick={handleDownload}
          disabled={exporting}
          className='h-11 sm:h-10'
        >
          {exporting ? 'Preparing…' : 'Download data'}
        </Button>
      }
    >
      {message ? (
        <p role='status' className='mt-3 text-xs text-success'>
          {message}
        </p>
      ) : null}
      <ErrorNote className='mt-3'>{error}</ErrorNote>
    </SettingsCard>
  )
}

export function DangerCard() {
  const { signOut } = useAuth()
  const { currentUser, deleteProfile } = useCurrentUser()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    if (!currentUser) return
    setDeleting(true)
    setError('')
    try {
      await deleteProfile(currentUser.id)
      setOpen(false)
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete profile')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <SettingsCard
      title='Danger zone'
      description='Permanently delete your profile and all saved financial records'
      danger
      action={
        <button
          type='button'
          onClick={() => setOpen(true)}
          className='h-11 rounded-full bg-error-container px-4 text-sm font-semibold text-on-error-container transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error sm:h-10'
        >
          Delete profile
        </button>
      }
    >
      <DeleteProfileDialog
        open={open}
        profileName={currentUser?.name}
        onCancel={() => {
          setOpen(false)
          setError('')
        }}
        onConfirm={handleDelete}
        loading={deleting}
        error={error}
      />
    </SettingsCard>
  )
}
