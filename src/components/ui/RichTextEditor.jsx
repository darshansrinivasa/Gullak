import { useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeRichTextHtml } from '../../utils/richText'

function ToolbarButton({ label, onClick, disabled = false }) {
  return (
    <button
      type='button'
      disabled={disabled}
      onMouseDown={(e) => {
        // Prevent focus leaving editor on click.
        e.preventDefault()
      }}
      onClick={onClick}
      className='rounded-md border border-outline-variant bg-surface px-2 py-1 text-xs font-medium text-on-surface hover:bg-surface-low disabled:opacity-50'
    >
      {label}
    </button>
  )
}

export default function RichTextEditor({
  label,
  value,
  onChange,
  placeholder = 'Write…',
  className = '',
}) {
  const ref = useRef(null)
  const [focused, setFocused] = useState(false)

  const safeValue = useMemo(() => sanitizeRichTextHtml(value), [value])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (el.innerHTML !== safeValue) {
      el.innerHTML = safeValue || ''
    }
  }, [safeValue])

  const exec = (command, arg) => {
    if (typeof document === 'undefined') return
    document.execCommand(command, false, arg)
    const el = ref.current
    if (!el) return
    onChange?.(sanitizeRichTextHtml(el.innerHTML))
  }

  const handleInput = () => {
    const el = ref.current
    if (!el) return
    onChange?.(sanitizeRichTextHtml(el.innerHTML))
  }

  const showPlaceholder =
    !focused && !(safeValue && safeValue.replace(/<br\s*\/?>/g, '').trim())

  return (
    <div className={className}>
      {label ? <label className='kl-label'>{label}</label> : null}

      <div className='mb-2 flex flex-wrap gap-2'>
        <ToolbarButton label='Bold' onClick={() => exec('bold')} />
        <ToolbarButton label='Italic' onClick={() => exec('italic')} />
        <ToolbarButton label='Underline' onClick={() => exec('underline')} />
        <ToolbarButton
          label='Bullets'
          onClick={() => exec('insertUnorderedList')}
        />
        <ToolbarButton
          label='Numbered'
          onClick={() => exec('insertOrderedList')}
        />
        <ToolbarButton
          label='Quote'
          onClick={() => exec('formatBlock', 'blockquote')}
        />
        <ToolbarButton
          label='Code'
          onClick={() => exec('formatBlock', 'pre')}
        />
        <ToolbarButton
          label='Link'
          onClick={() => {
            const href = window.prompt(
              'Link URL (https:// or file://)',
              'https://',
            )
            if (!href) return
            exec('createLink', href)
          }}
        />
        <ToolbarButton label='Clear' onClick={() => exec('removeFormat')} />
      </div>

      <div className='relative'>
        {showPlaceholder ? (
          <div className='pointer-events-none absolute left-3 top-2 text-sm text-on-surface-variant'>
            {placeholder}
          </div>
        ) : null}
        <div
          ref={ref}
          contentEditable
          role='textbox'
          aria-multiline='true'
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onInput={handleInput}
          className='kl-input min-h-[120px]'
        />
      </div>
    </div>
  )
}
