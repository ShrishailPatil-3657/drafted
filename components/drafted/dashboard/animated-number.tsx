"use client"

import * as React from "react"
import {
  animate,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  motion,
} from "framer-motion"

type AnimatedNumberProps = {
  value: number
  /** Decimal places to render (e.g. 1 for "4.7"). */
  decimals?: number
  /** Render with thousands separators (e.g. "24,810"). */
  separator?: boolean
  suffix?: string
  className?: string
  duration?: number
}

/**
 * Counts up to `value` once, the first time it scrolls into view.
 * Honors prefers-reduced-motion by rendering the final value immediately.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  separator = true,
  suffix = "",
  className,
  duration = 1.1,
}: AnimatedNumberProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()
  const mv = useMotionValue(0)

  const text = useTransform(mv, (latest) => {
    const fixed = latest.toFixed(decimals)
    if (!separator) return `${fixed}${suffix}`
    const [int, frac] = fixed.split(".")
    const grouped = Number(int).toLocaleString("en-US")
    return `${frac ? `${grouped}.${frac}` : grouped}${suffix}`
  })

  React.useEffect(() => {
    if (reduce) {
      mv.set(value)
      return
    }
    if (!inView) return
    const controls = animate(mv, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
    })
    return () => controls.stop()
  }, [inView, reduce, value, duration, mv])

  return <motion.span ref={ref} className={className}>{text}</motion.span>
}
