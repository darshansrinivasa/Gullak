import { useState } from 'react'
import { useAccounts } from '../../context/AccountContext.jsx'
import { useCurrentUser } from '../../context/CurrentUserContext.jsx'
import { useSettings } from '../../context/SettingsContext.jsx'
import { CURRENCIES, LANDING_PAGES } from '../../data/preferences/defaults.js'
import { USER_PREF_KEYS } from '../../data/preferences/keys.js'
import { getIncomeExpenseAccounts } from '../../utils/transactionAccountSelection'
import Button from '../ui/Button'
import ErrorNote from '../ui/ErrorNote'
import Input from '../ui/Input'
import Select from '../ui/Select'
import AvatarColorPicker from './AvatarColorPicker'
import SettingsCard from './SettingsCard'
import SettingsRow from './SettingsRow'
import Toggle from './Toggle'

function NameField() {
  const { currentUser, updateUser } = useCurrentUser()
  const savedName = currentUser?.name ?? ''
  const [name, setName] = useState(savedName)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const changed = name.trim() !== '' && name.trim() !== savedName

  const save = async (e) => {
    e.preventDefault()
    setStatus('saving')
    setError('')
    try {
      await updateUser(currentUser.id, { name: name.trim() })
      setStatus('saved')
    } catch (err) {
      setStatus('')
      setError(err instanceof Error ? err.message : 'Could not save name')
    }
  }

  return (
    <form onSubmit={save}>
      <div className='flex gap-2'>
        <Input
          id='display-name'
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setStatus('')
          }}
          placeholder='Your name'
          className='min-w-0 flex-1'
        />
        {changed ? (
          <Button type='submit' disabled={status === 'saving'}>
            {status === 'saving' ? 'Saving…' : 'Save'}
          </Button>
        ) : null}
      </div>
      <p role='status' className='text-xs text-success'>
        {status === 'saved' ? <span className='mt-1.5 block'>Saved</span> : null}
      </p>
      <ErrorNote className='mt-2'>{error}</ErrorNote>
    </form>
  )
}

export default function PreferenceCards() {
  const { preferences, loading, updatePreferences, currentUser } = useSettings()
  const { operationalAccounts } = useAccounts()
  const [error, setError] = useState('')

  if (loading) {
    return (
      <p className='text-sm text-on-surface-variant'>Loading preferences…</p>
    )
  }
  if (!preferences) {
    return (
      <ErrorNote className=''>
        Your preferences could not be loaded. Refresh the page to try again.
      </ErrorNote>
    )
  }

  const set = async (key, value) => {
    setError('')
    try {
      await updatePreferences({ [key]: String(value) })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save preference')
    }
  }

  const toggleRow = (key, checked, label, description) => (
    <SettingsRow label={label} description={description} htmlFor={key} inline>
      <Toggle
        id={key}
        label={label}
        checked={checked}
        onChange={(value) => set(key, value)}
      />
    </SettingsRow>
  )

  const accounts = getIncomeExpenseAccounts(operationalAccounts)
  // The saved account may have been deleted since.
  const defaultAccountId = accounts.some(
    (a) => a.id === preferences.defaultAccountId,
  )
    ? preferences.defaultAccountId
    : ''

  return (
    <>
      <ErrorNote className=''>{error}</ErrorNote>

      <SettingsCard title='Personal details'>
        <SettingsRow
          label='Display name'
          description='Used in your dashboard greeting'
          htmlFor='display-name'
        >
          <NameField key={currentUser?.id} />
        </SettingsRow>
        <SettingsRow
          label='Currency'
          description='Changes the symbol and number format. Amounts are not converted.'
          htmlFor='currency'
        >
          <Select
            id='currency'
            value={preferences.preferredCurrency}
            onChange={(e) =>
              set(USER_PREF_KEYS.PREFERRED_CURRENCY, e.target.value)
            }
          >
            {CURRENCIES.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
        </SettingsRow>
        <SettingsRow
          label='Start page'
          description='Opens first when you sign in'
          htmlFor='start-page'
        >
          <Select
            id='start-page'
            value={preferences.defaultLandingPage}
            onChange={(e) =>
              set(USER_PREF_KEYS.DEFAULT_LANDING_PAGE, e.target.value)
            }
          >
            {LANDING_PAGES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </SettingsRow>
        <SettingsRow label='Colour theme' description='Used across the whole app'>
          <AvatarColorPicker
            value={preferences.avatarColor}
            onChange={(id) => set(USER_PREF_KEYS.AVATAR_COLOR, id)}
          />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title='Transaction preferences'>
        <SettingsRow
          label='Default account'
          description='Pre-selected when adding a transaction'
          htmlFor='default-account'
        >
          <Select
            id='default-account'
            value={defaultAccountId}
            onChange={(e) =>
              set(USER_PREF_KEYS.DEFAULT_ACCOUNT_ID, e.target.value)
            }
          >
            <option value=''>First account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.accountName}
              </option>
            ))}
          </Select>
        </SettingsRow>
        {toggleRow(
          USER_PREF_KEYS.HIDE_BALANCES_ON_OPEN,
          preferences.hideBalancesOnOpen,
          'Hide balances on open',
          'Mask dashboard amounts until you tap Show balance',
        )}
        {toggleRow(
          USER_PREF_KEYS.DEFAULT_TRANSACTION_DATE_TODAY,
          preferences.defaultTransactionDateToday,
          "Start with today's date",
          'Fills in the date on new transactions',
        )}
        {toggleRow(
          USER_PREF_KEYS.ALLOW_NEGATIVE_BALANCES,
          preferences.allowNegativeBalances,
          'Allow negative balances',
          'Lets you save spending beyond what an account holds',
        )}
        {preferences.allowNegativeBalances
          ? toggleRow(
              USER_PREF_KEYS.SHOW_NEGATIVE_BALANCE_WARNING,
              preferences.showNegativeBalanceWarning,
              'Warn before going negative',
              'Asks you to confirm before saving',
            )
          : null}
      </SettingsCard>
    </>
  )
}
