"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useIsMobile } from "@/hooks/use-mobile"
import dashboardData from "@/app/dashboard/data.json"

type ChartEntry = { date: string; impressions: number }

const chartConfig = {
  impressions: {
    label: "Impressions",
    color: "var(--primary)",
  },
}

export function PostActivityChart() {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("90d")

  const filtered = React.useMemo(() => {
    const data = dashboardData.chartData as ChartEntry[]
    const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90
    return data.slice(-days)
  }, [timeRange])

  return (
    <div>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold leading-none">Post impressions</p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Estimated daily reach from all active posts
          </p>
        </div>

        {isMobile ? (
          <Select value={timeRange} onValueChange={(v) => { if (v !== null) setTimeRange(v) }}>
            <SelectTrigger className="h-8 w-27.5 rounded-lg text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="text-xs">Last 90 days</SelectItem>
              <SelectItem value="30d" className="text-xs">Last 30 days</SelectItem>
              <SelectItem value="7d" className="text-xs">Last 7 days</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <ToggleGroup
            value={[timeRange]}
            onValueChange={(v) => { const next = v.find((x) => x !== timeRange); if (next) setTimeRange(next) }}
            className="rounded-lg border border-border/60 p-0.5"
          >
            {["7d", "30d", "90d"].map((v) => (
              <ToggleGroupItem
                key={v}
                value={v}
                className="h-7 rounded-md px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {v === "7d" ? "7 days" : v === "30d" ? "30 days" : "90 days"}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </div>

      <ChartContainer config={chartConfig} className="aspect-auto h-52 w-full">
        <AreaChart data={filtered} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="impressionsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.22} />
              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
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
            tickFormatter={(v) => {
              const d = new Date(v)
              return d.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })
            }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickFormatter={(v: number) =>
              v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
            }
          />
          <ChartTooltip
            cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
            content={
              <ChartTooltipContent
                labelFormatter={(v) =>
                  new Date(v).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })
                }
                formatter={(v) => [
                  Number(v).toLocaleString(),
                  "impressions",
                ]}
                indicator="dot"
              />
            }
          />
          <Area
            dataKey="impressions"
            type="monotone"
            stroke="var(--primary)"
            strokeWidth={1.5}
            fill="url(#impressionsFill)"
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0 }}
          />
        </AreaChart>
      </ChartContainer>
    </div>
  )
}
