import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * Dialog for forms: centred on larger screens, a bottom sheet on phones.
 * Mount it to open it. Clicking outside does not close it, so typing isn't lost.
 */
export default function Sheet({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    // Otherwise the browser highlights the close button.
    dialog.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className='mx-auto mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-outline-variant bg-surface-container-lowest text-on-surface shadow-kl-lg outline-none backdrop:bg-black/60 sm:my-auto sm:max-w-2xl sm:rounded-3xl'
    >
      <header className='sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest py-3 pl-5 pr-3 sm:pl-6'>
        <h2 className='text-[17px] font-bold tracking-tight'>{title}</h2>
        <button
          type='button'
          aria-label='Close'
          onClick={onClose}
          className='flex h-11 w-11 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
        >
          <X className='h-5 w-5' aria-hidden />
        </button>
      </header>
      <div className='p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6'>
        {children}
      </div>
    </dialog>
  )
}
