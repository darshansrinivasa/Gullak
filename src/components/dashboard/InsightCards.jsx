import { Link } from 'react-router-dom'
import { CircleAlert, Clock, PiggyBank, TrendingUp } from 'lucide-react'

const TONES = {
  error: { icon: CircleAlert, className: 'bg-error-container text-on-error-container' },
  warning: { icon: Clock, className: 'bg-warning/15 text-warning' },
  info: { icon: TrendingUp, className: 'bg-secondary-container text-on-secondary-container' },
  success: { icon: PiggyBank, className: 'bg-success/15 text-success' },
}

export default function InsightCards({ insights }) {
  if (insights.length === 0) return null
  return (
    <section
      aria-label='Insights'
      className='grid gap-3 md:auto-cols-fr md:grid-flow-col md:gap-4 xl:gap-6'
    >
      {insights.map((insight) => {
        const { icon: Icon, className } = TONES[insight.tone]
        return (
          <Link
            key={insight.id}
            to={insight.to}
            className='kl-card flex min-w-0 items-center gap-4 p-4 transition-colors duration-150 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${className}`}
            >
              <Icon className='h-5 w-5' aria-hidden />
            </span>
            <span className='min-w-0'>
              <span className='block text-sm font-semibold text-on-surface'>
                {insight.title}
              </span>
              <span className='mt-0.5 block text-xs text-on-surface-variant tabular-nums'>
                {insight.detail}
              </span>
            </span>
          </Link>
        )
      })}
    </section>
  )
}
