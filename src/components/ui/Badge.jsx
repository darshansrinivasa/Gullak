const variants = {
  income: 'bg-success/10 text-success',
  expense: 'bg-error-container text-on-error-container',
  transfer: 'bg-secondary-container text-on-secondary-container',
  withdrawal: 'bg-warning/10 text-warning',
  deposit: 'bg-success/10 text-success',
  credit_card_payment: 'bg-secondary-container text-on-secondary-container',
  category: 'bg-surface-container text-on-surface-variant',
  investment: 'bg-secondary-container text-secondary',
  default: 'bg-surface-container text-on-surface-variant',
}

export default function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize tabular-nums ${variants[variant] || variants.default} ${className}`}
    >
      {children}
    </span>
  )
}
