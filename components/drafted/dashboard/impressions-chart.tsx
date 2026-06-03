"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { motion, useReducedMotion } from "framer-motion"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useIsMobile } from "@/hooks/use-mobile"
import { ConnectLinkedInOverlay } from "./connect-linkedin"
import { getImpressionsSeries, IS_SAMPLE_DATA, type TimeRange } from "@/lib/dashboard/mock-data"

const chartConfig = {
  impressions: { label: "Impressions", color: "var(--signal)" },
}

export function ImpressionsChart({ connected = true }: { connected?: boolean }) {
  const isMobile = useIsMobile()
  const reduce = useReducedMotion()
  const [timeRange, setTimeRange] = React.useState<TimeRange>("30d")

  const filtered = React.useMemo(() => getImpressionsSeries(timeRange), [timeRange])

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="mb-3.5 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">Impressions</h2>
          <p className="mt-1 text-xs text-muted-foreground/70">
            Estimated daily reach across all active posts
          </p>
        </div>

        {!connected ? null : isMobile ? (
          <Select value={timeRange} onValueChange={(v) => { if (v) setTimeRange(v as TimeRange) }}>
            <SelectTrigger className="h-8 w-27.5 rounded-lg text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="7d" className="text-xs">Last 7 days</SelectItem>
              <SelectItem value="30d" className="text-xs">Last 30 days</SelectItem>
              <SelectItem value="90d" className="text-xs">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <ToggleGroup
            value={[timeRange]}
            onValueChange={(v) => { const next = v.find((x) => x !== timeRange); if (next) setTimeRange(next as TimeRange) }}
            className="rounded-lg border border-border/60 p-0.5"
          >
            {(["7d", "30d", "90d"] as const).map((v) => (
              <ToggleGroupItem
                key={v}
                value={v}
                className="h-7 rounded-md px-3 text-xs data-[state=on]:bg-muted data-[state=on]:text-foreground"
              >
                {v === "7d" ? "7d" : v === "30d" ? "30d" : "90d"}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/40 p-4">
        {!connected && (
          <ConnectLinkedInOverlay
            variant="compact"
          />
        )}
        {connected && IS_SAMPLE_DATA && (
          <span className="absolute right-4 top-4 z-10 rounded-full border border-border/70 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.08em] text-muted-foreground/60">
            Sample data
          </span>
        )}
        <ChartContainer config={chartConfig} className="aspect-auto h-52 w-full">
          <AreaChart data={filtered} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="impressionsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--signal)" stopOpacity={0.26} />
                <stop offset="95%" stopColor="var(--signal)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.4} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={timeRange === "7d" ? 0 : timeRange === "30d" ? 10 : 20}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
            />
            <ChartTooltip
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              content={
                <ChartTooltipContent
                  labelFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                  formatter={(v) => [Number(v).toLocaleString(), "impressions"]}
                  indicator="dot"
                />
              }
            />
            <Area
              dataKey="impressions"
              type="monotone"
              stroke="var(--signal)"
              strokeWidth={2}
              fill="url(#impressionsFill)"
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
              isAnimationActive={!reduce}
            />
          </AreaChart>
        </ChartContainer>
      </div>
    </motion.section>
  )
}
