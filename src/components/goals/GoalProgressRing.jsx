/**
 * Circular progress. Rounds down, so 100% only shows once it is reached.
 */
export default function GoalProgressRing({
  percent,
  size = 72,
  stroke = 6,
  className = '',
}) {
  const p = Math.min(100, Math.max(0, Number(percent) || 0))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c - (p / 100) * c

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className='-rotate-90 transform'>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill='none'
          strokeWidth={stroke}
          className='text-surface-container-highest'
          stroke='currentColor'
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill='none'
          strokeWidth={stroke}
          strokeLinecap='round'
          className='text-primary'
          stroke='currentColor'
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className='pointer-events-none absolute text-center text-sm font-semibold tabular-nums text-on-surface'>
        {Math.floor(p)}%
      </span>
    </div>
  )
}
