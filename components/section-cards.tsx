import * as React from "react"
import { TrendingUpIcon, TrendingDownIcon } from "lucide-react"

const kpis = [
  {
    label: "Posts drafted",
    sublabel: "this week",
    value: "12",
    trend: "+4 vs last week",
    up: true,
  },
  {
    label: "Published",
    sublabel: "this month",
    value: "47",
    trend: "+12% month-over-month",
    up: true,
  },
  {
    label: "Avg post reach",
    sublabel: "per post",
    value: "3,210",
    trend: "+8% this month",
    up: true,
  },
  {
    label: "Voice accuracy",
    sublabel: "approval rate",
    value: "78%",
    trend: "+5 pts this week",
    up: true,
  },
]

export function AnalyticsCards() {
  return (
    <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/30 bg-linear-to-br from-indigo-50/50 to-transparent dark:from-indigo-950/20 dark:to-transparent px-6 py-5 flex flex-col gap-8 @xl/main:flex-row @xl/main:items-start">
      {kpis.map((kpi, i) => (
        <React.Fragment key={kpi.label}>
          {i > 0 && (
            <div className="hidden @xl/main:block w-px bg-indigo-100 dark:bg-indigo-900/40 self-stretch shrink-0" />
          )}
          <div className="flex flex-col min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground/60">
              {kpi.label} · {kpi.sublabel}
            </p>
            <p className="mt-1.5 text-[1.75rem] font-semibold tracking-tight tabular-nums leading-none">
              {kpi.value}
            </p>
            <div className="mt-2 flex items-center gap-1">
              {kpi.up ? (
                <TrendingUpIcon className="size-3 shrink-0 text-emerald-500" />
              ) : (
                <TrendingDownIcon className="size-3 shrink-0 text-rose-500" />
              )}
              <span
                className={
                  kpi.up
                    ? "text-[10px] text-emerald-600 dark:text-emerald-400"
                    : "text-[10px] text-rose-600 dark:text-rose-400"
                }
              >
                {kpi.trend}
              </span>
            </div>
          </div>
        </React.Fragment>
      ))}
    </div>
  )
}
