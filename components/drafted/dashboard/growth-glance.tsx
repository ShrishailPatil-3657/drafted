"use client"

import { motion, useReducedMotion } from "framer-motion"
import { AnimatedNumber } from "./animated-number"
import type { GrowthMetric } from "@/lib/dashboard/mock-data"

export function GrowthGlance({ metrics }: { metrics: GrowthMetric[] }) {
  const reduce = useReducedMotion()

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.6, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="overflow-hidden rounded-2xl border border-border/70 bg-card/40 p-5"
    >
      <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground/70">
        Content health
      </p>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
        {metrics.map((m) => {
          const decimals = m.suffix === "%" ? 0 : 0
          return (
            <div key={m.key}>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[1.35rem] font-semibold tracking-tight tabular-nums">
                  <AnimatedNumber
                    value={m.value}
                    decimals={decimals}
                    separator={decimals === 0 && !m.suffix}
                    suffix={m.suffix ?? ""}
                  />
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground/70">{m.label}</p>
              <p className="text-[0.62rem] text-muted-foreground/50">{m.delta}</p>
            </div>
          )
        })}
      </div>
    </motion.section>
  )
}
