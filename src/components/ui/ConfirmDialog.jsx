import { AlertTriangle, X } from 'lucide-react'
import Button from './Button'
import Card from './Card'

/**
 * Accessible confirmation / warning dialog.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  detail,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'warning',
  confirmVariant = 'primary',
  error = '',
}) {
  if (!open) return null

  const iconClass =
    variant === 'warning'
      ? 'bg-warning/10 text-warning'
      : 'bg-error-container text-error'

  const confirmButtonClass =
    confirmVariant === 'destructive'
      ? 'bg-error text-on-error hover:opacity-90'
      : undefined

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-4'
      role='alertdialog'
      aria-modal='true'
      aria-labelledby='confirm-dialog-title'
      aria-describedby='confirm-dialog-desc'
    >
      <button
        type='button'
        className='absolute inset-0 bg-black/60 backdrop-blur-sm'
        onClick={onCancel}
        aria-label='Close dialog'
      />

      <Card className='relative z-10 w-full max-w-md p-6 shadow-kl-lg'>
        <button
          type='button'
          onClick={onCancel}
          className='absolute right-4 top-4 rounded p-2 text-on-surface-variant hover:bg-surface-low'
          aria-label='Close'
        >
          <X className='h-4 w-4' />
        </button>

        <div className='flex gap-4'>
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${iconClass}`}
          >
            <AlertTriangle className='h-5 w-5' aria-hidden />
          </div>

          <div className='min-w-0 flex-1 pr-6'>
            <h2
              id='confirm-dialog-title'
              className='text-headline-card text-on-surface'
            >
              {title}
            </h2>
            <p
              id='confirm-dialog-desc'
              className='mt-2 text-body-md text-on-surface-variant'
            >
              {message}
            </p>
            {detail && (
              <p className='mt-2 rounded border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-on-surface'>
                {detail}
              </p>
            )}
            {error ? (
              <p className='mt-2 text-sm text-error' role='alert'>
                {error}
              </p>
            ) : null}

            <div className='mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
              <Button type='button' variant='secondary' onClick={onCancel}>
                {cancelLabel}
              </Button>
              <Button
                type='button'
                onClick={onConfirm}
                className={confirmButtonClass}
              >
                {confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
