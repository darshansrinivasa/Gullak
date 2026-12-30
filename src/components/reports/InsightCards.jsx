import {
  Activity,
  PiggyBank,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import IconTile from '../ui/IconTile'

const TONES = {
  positive: { icon: PiggyBank, className: 'bg-success/15 text-success' },
  warning: { icon: TrendingDown, className: 'bg-warning/15 text-warning' },
  expense: { icon: ShoppingBag },
  investment: { icon: TrendingUp, className: 'bg-secondary-container text-secondary' },
  neutral: { icon: Activity },
}

export default function InsightCards({ insights }) {
  return (
    <div className='grid gap-3 sm:grid-cols-2 md:gap-4 xl:gap-6'>
      {insights.map((insight) => (
        <article key={insight.id} className='kl-card flex min-w-0 gap-4'>
          <IconTile {...(TONES[insight.tone] ?? TONES.neutral)} />
          <div className='min-w-0'>
            <p className='text-[13px] text-on-surface-variant'>
              {insight.title}
            </p>
            <p className='mt-0.5 break-words text-[17px] font-bold tabular-nums text-on-surface'>
              {insight.value}
            </p>
            {insight.detail ? (
              <p className='mt-0.5 text-xs tabular-nums text-on-surface-variant'>
                {insight.detail}
              </p>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  )
}
