'use client'

import { motion } from 'framer-motion'
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import type { Post } from '@/components/drafted/dashboard/post-card'

interface PostActivityChartProps {
  posts: Post[]
}

const chartConfig = {
  drafts: {
    label: 'Drafts',
    color: '#52525b',
  },
  published: {
    label: 'Published',
    color: '#a1a1aa',
  },
} satisfies ChartConfig

function getLast30Days(): Array<{ date: string; drafts: number; published: number }> {
  const days = []
  const today = new Date()
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    days.push({ date: d.toISOString().substring(0, 10), drafts: 0, published: 0 })
  }
  return days
}

function buildChartData(posts: Post[]) {
  const days = getLast30Days()
  const byDate = new Map(days.map((d) => [d.date, d]))
  for (const post of posts) {
    const date = post.createdAt.substring(0, 10)
    const entry = byDate.get(date)
    if (!entry) continue
    if (post.status === 'draft') entry.drafts++
    if (post.status === 'published') entry.published++
  }
  return days
}

export function PostActivityChart({ posts }: PostActivityChartProps) {
  const data = buildChartData(posts)

  return (
    <motion.div
      className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 backdrop-blur-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="space-y-0.5">
          <p className="text-zinc-300 text-sm font-medium">Post activity</p>
          <p className="text-zinc-600 text-xs">Last 30 days</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-xs text-zinc-600">
            <span className="w-2 h-2 rounded-full bg-zinc-600" />
            Drafts
          </span>
          <span className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="w-2 h-2 rounded-full bg-zinc-400" />
            Published
          </span>
        </div>
      </div>

      <ChartContainer config={chartConfig} className="h-45 w-full">
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="fillDrafts" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-drafts)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-drafts)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="fillPublished" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-published)" stopOpacity={0.4} />
              <stop offset="95%" stopColor="var(--color-published)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(63,63,70,0.35)" />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={40}
            tick={{ fill: '#52525b', fontSize: 11 }}
            tickFormatter={(v: string) =>
              new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            }
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(v) =>
                  new Date(String(v)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                }
                indicator="dot"
              />
            }
          />
          <Area
            dataKey="drafts"
            type="monotone"
            fill="url(#fillDrafts)"
            stroke="var(--color-drafts)"
            strokeWidth={1.5}
          />
          <Area
            dataKey="published"
            type="monotone"
            fill="url(#fillPublished)"
            stroke="var(--color-published)"
            strokeWidth={1.5}
          />
        </AreaChart>
      </ChartContainer>
    </motion.div>
  )
}
