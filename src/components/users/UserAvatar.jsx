/* eslint-disable react-refresh/only-export-components -- exports helper used by multiple screens */
import { AVATAR_COLORS } from '../../data/preferences/defaults.js'
import { resolveColorTheme } from '../../data/themes/palettes.js'

const palette = AVATAR_COLORS.map((c) => c.swatch)

function colorForName(name) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return palette[Math.abs(hash) % palette.length]
}

export function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function UserAvatar({
  name,
  size = 'md',
  className = '',
  colorId,
}) {
  const theme = colorId ? resolveColorTheme(colorId) : null
  const bg = theme?.swatch ?? colorForName(name)
  const fg = theme?.onSwatch ?? '#FFFFFF'
  const sizes = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-12 w-12 text-sm',
    lg: 'h-16 w-16 text-lg',
    xl: 'h-20 w-20 text-xl',
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold shadow-md ${sizes[size]} ${className}`}
      style={{ backgroundColor: bg, color: fg }}
      aria-hidden
    >
      {getInitials(name)}
    </div>
  )
}
