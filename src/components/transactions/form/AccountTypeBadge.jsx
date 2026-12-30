import { formatAccountTypeBadge } from '../../../utils/accountMovement'

export default function AccountTypeBadge({ account, className = '' }) {
  const label = formatAccountTypeBadge(account)
  if (!label) return null
  return (
    <span
      className={`inline-flex rounded-full bg-surface-container px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-on-surface-variant ${className}`}
    >
      {label}
    </span>
  )
}
