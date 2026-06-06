import { BarChart2Icon, CalendarIcon, TrendingUpIcon } from 'lucide-react'

export const metadata = { title: 'Analytics — Drafted OS' }

const UPCOMING = [
  {
    icon: TrendingUpIcon,
    title: 'Post performance',
    description: 'Impressions, reach, and engagement per post — so you know what actually lands.',
  },
  {
    icon: BarChart2Icon,
    title: 'Voice accuracy over time',
    description: 'Track how your approval rate improves as the AI learns your voice.',
  },
  {
    icon: CalendarIcon,
    title: 'Publishing cadence',
    description: 'Consistency score, best-performing days, and momentum streaks.',
  },
]

export default function AnalyticsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-zinc-800">
        <BarChart2Icon className="size-6 text-zinc-400" />
      </div>

      <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-50">
        Analytics
      </h1>
      <p className="mt-3 text-sm text-zinc-400">
        Coming soon. We&rsquo;re building real signal — not vanity metrics.
      </p>

      <div className="mt-12 grid gap-3 text-left">
        {UPCOMING.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="flex gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-5 py-4"
          >
            <div className="mt-0.5 shrink-0">
              <Icon className="size-4 text-zinc-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-200">{title}</p>
              <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-10 text-xs text-zinc-600">
        In the meantime, your publishing cadence and approval rate live on the dashboard.
      </p>
    </div>
  )
}
