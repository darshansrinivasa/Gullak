export default function ProgressBar({
  label,
  percent,
  tone = 'bg-primary',
  track = 'bg-surface-container-high',
  className = '',
}) {
  const value = Math.min(100, Math.max(0, Number(percent) || 0))
  return (
    <div
      role='progressbar'
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2 overflow-hidden rounded-full ${track} ${className}`}
    >
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${value}%` }} />
    </div>
  )
}
