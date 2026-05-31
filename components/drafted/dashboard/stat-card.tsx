'use client'

import { motion, useAnimation } from 'framer-motion'
import { type LucideIcon, Link2 } from 'lucide-react'
import { useEffect, useRef } from 'react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  locked?: boolean
  lockedLabel?: string
}

function AnimatedValue({ value }: { value: string | number }) {
  const isNumber = typeof value === 'number'
  if (!isNumber) return <span>{value}</span>

  return (
    <motion.span
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      {value}
    </motion.span>
  )
}

export function StatCard({ title, value, subtitle, icon: Icon, locked, lockedLabel }: StatCardProps) {
  const iconControls = useAnimation()
  const hovered = useRef(false)

  function handleHoverStart() {
    hovered.current = true
    iconControls.start({ scale: 1.15, rotate: 8, transition: { type: 'spring', stiffness: 400, damping: 15 } })
  }

  function handleHoverEnd() {
    hovered.current = false
    iconControls.start({ scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 300, damping: 20 } })
  }

  if (locked) {
    return (
      <motion.div
        className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden cursor-pointer group"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        whileHover={{ borderColor: 'rgba(113, 113, 122, 0.4)' }}
      >
        <div className="flex items-center justify-between">
          <span className="text-zinc-600 text-xs font-medium uppercase tracking-wider">{title}</span>
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Icon className="w-4 h-4 text-zinc-700" />
          </motion.div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-zinc-700 text-3xl font-display font-medium">——</span>
          <div className="flex items-center gap-1.5 text-zinc-600 text-xs group-hover:text-zinc-500 transition-colors">
            <Link2 className="w-3 h-3" />
            <span>{lockedLabel ?? 'Connect LinkedIn'}</span>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-transparent to-zinc-900/20 pointer-events-none" />
      </motion.div>
    )
  }

  return (
    <motion.div
      className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden backdrop-blur-sm cursor-default"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      onHoverStart={handleHoverStart}
      onHoverEnd={handleHoverEnd}
      whileHover={{ borderColor: 'rgba(113, 113, 122, 0.5)', backgroundColor: 'rgba(24, 24, 27, 0.8)' }}
    >
      <div className="flex items-center justify-between">
        <span className="text-zinc-500 text-xs font-medium uppercase tracking-wider">{title}</span>
        <motion.div animate={iconControls}>
          <Icon className="w-4 h-4 text-zinc-500" />
        </motion.div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-zinc-50 text-3xl font-display font-medium tabular-nums">
          <AnimatedValue value={value} />
        </span>
        {subtitle && (
          <span className="text-zinc-600 text-xs">{subtitle}</span>
        )}
      </div>
    </motion.div>
  )
}
