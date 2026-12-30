import { useRef, useState } from 'react'
import { CheckCircle2, FileUp, Upload } from 'lucide-react'
import Button from '../ui/Button'
import Select from '../ui/Select'
import {
  getPortfolioSyncBrokers,
  parseBrokerHoldingsCsv,
} from '../../data/brokerSync/index.js'
import { syncStockPortfolio } from '../../utils/portfolioSync.js'

const brokers = getPortfolioSyncBrokers()

export default function PortfolioSyncPanel({
  existingAccounts = [],
  createAccount,
  updateAccount,
  onSyncComplete,
  onFinish,
}) {
  const fileInputRef = useRef(null)
  const [brokerId, setBrokerId] = useState(brokers[0]?.id ?? '')
  const [fileName, setFileName] = useState('')
  const [parsedHoldings, setParsedHoldings] = useState(null)
  const [parseWarnings, setParseWarnings] = useState([])
  const [error, setError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState(null)

  const resetFileState = () => {
    setFileName('')
    setParsedHoldings(null)
    setParseWarnings([])
    setError('')
    setSyncResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleBrokerChange = (e) => {
    setBrokerId(e.target.value)
    resetFileState()
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    setError('')
    setSyncResult(null)

    if (!file) {
      resetFileState()
      return
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a CSV file exported from your broker.')
      resetFileState()
      return
    }

    try {
      const text = await file.text()
      const { holdings, errors = [] } = parseBrokerHoldingsCsv(brokerId, text)
      setFileName(file.name)
      setParsedHoldings(holdings)
      setParseWarnings(errors)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to parse the CSV file.',
      )
      setFileName(file.name)
      setParsedHoldings(null)
      setParseWarnings([])
    }
  }

  const handleSync = async () => {
    if (!parsedHoldings?.length) return

    setSyncing(true)
    setError('')

    try {
      const result = await syncStockPortfolio({
        brokerId,
        holdings: parsedHoldings,
        existingAccounts,
        createAccount,
        updateAccount,
      })
      setSyncResult(result)
      await onSyncComplete?.(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Portfolio sync failed.')
    } finally {
      setSyncing(false)
    }
  }

  const previewSymbols =
    parsedHoldings?.slice(0, 12).map((h) => h.instrumentName) ?? []

  return (
    <div className='space-y-4'>
      <Select
        label='Broker'
        name='syncBroker'
        value={brokerId}
        onChange={handleBrokerChange}
      >
        {brokers.map((broker) => (
          <option key={broker.id} value={broker.id}>
            {broker.label}
          </option>
        ))}
      </Select>

      <div>
        <p className='mb-1.5 text-sm font-medium text-on-surface'>
          Holdings CSV
        </p>
        <div className='flex flex-wrap items-center gap-3'>
          <input
            ref={fileInputRef}
            type='file'
            accept='.csv,text/csv'
            onChange={handleFileChange}
            className='hidden'
            id='portfolio-sync-csv'
          />
          <label
            htmlFor='portfolio-sync-csv'
            className='inline-flex cursor-pointer items-center gap-2 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm font-medium text-on-surface transition hover:bg-background '
          >
            <FileUp className='h-4 w-4' />
            Choose file
          </label>
          {fileName ? (
            <span className='text-sm text-on-surface-variant'>{fileName}</span>
          ) : (
            <span className='text-sm text-on-surface-variant'>
              Export holdings from Zerodha Console as CSV
            </span>
          )}
        </div>
      </div>

      {parsedHoldings ? (
        <div className='rounded-xl border border-outline-variant bg-background/70 p-4 '>
          <p className='text-sm font-semibold text-on-surface'>
            Portfolio summary
          </p>
          <p className='mt-1 text-sm text-on-surface-variant'>
            {parsedHoldings.length} holding
            {parsedHoldings.length === 1 ? '' : 's'} found
          </p>
          <div className='mt-3 flex flex-wrap gap-2'>
            {previewSymbols.map((symbol) => (
              <span
                key={symbol}
                className='rounded-md bg-surface px-2 py-1 text-xs font-medium text-on-surface ring-1 ring-outline-variant '
              >
                {symbol}
              </span>
            ))}
            {parsedHoldings.length > previewSymbols.length ? (
              <span className='rounded-md px-2 py-1 text-xs text-on-surface-variant'>
                +{parsedHoldings.length - previewSymbols.length} more
              </span>
            ) : null}
          </div>
          {parseWarnings.length > 0 ? (
            <p className='mt-3 text-xs text-warning'>
              {parseWarnings.length} row{parseWarnings.length === 1 ? '' : 's'}{' '}
              skipped during parsing.
            </p>
          ) : null}
        </div>
      ) : null}

      {syncResult ? (
        <div className='rounded-xl border border-primary/20 bg-primary/10 p-4'>
          <div className='flex items-start gap-3'>
            <CheckCircle2 className='mt-0.5 h-5 w-5 shrink-0 text-primary' />
            <div className='min-w-0 flex-1'>
              <p className='font-semibold text-primary'>
                Portfolio updated successfully
              </p>
              <ul className='mt-2 space-y-1 text-sm text-primary'>
                <li>Created: {syncResult.created}</li>
                <li>Updated: {syncResult.updated}</li>
                <li>Skipped: {syncResult.skipped}</li>
                {syncResult.markedSold > 0 ? (
                  <li>Marked as no longer held: {syncResult.markedSold}</li>
                ) : null}
              </ul>
            </div>
          </div>
          <Button type='button' className='mt-4' onClick={onFinish}>
            Finish
          </Button>
        </div>
      ) : (
        <Button
          type='button'
          onClick={handleSync}
          disabled={!parsedHoldings?.length || syncing}
        >
          <Upload className='h-4 w-4' />
          {syncing ? 'Syncing portfolio…' : 'Upload & sync portfolio'}
        </Button>
      )}

      {error ? <p className='text-sm text-error'>{error}</p> : null}
    </div>
  )
}
