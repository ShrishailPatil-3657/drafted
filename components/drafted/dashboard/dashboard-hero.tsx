'use client'

import { motion } from 'framer-motion'
import { PenLine, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface DashboardHeroProps {
  firstName: string
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardHero({ firstName }: DashboardHeroProps) {
  const greeting = getGreeting()

  return (
    <motion.div
      className="relative bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 overflow-hidden backdrop-blur-sm h-full flex flex-col justify-between gap-6"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      style={{
        boxShadow: '0 0 0 1px rgba(39,39,42,0.8), inset 0 1px 0 rgba(255,255,255,0.03)',
      }}
    >
      {/* Subtle ambient glow */}
      <div className="absolute -top-20 -left-10 w-60 h-60 rounded-full bg-zinc-800/20 blur-3xl pointer-events-none" />

      <div className="relative space-y-1">
        <p className="text-zinc-500 text-sm">
          {greeting}, {firstName}.
        </p>
        <h1 className="text-zinc-50 text-2xl font-display font-medium leading-snug">
          What&apos;s on your mind today?
        </h1>
        <p className="text-zinc-500 text-sm pt-1">
          Your voice profile is ready. Let&apos;s draft something worth publishing.
        </p>
      </div>

      <motion.div
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="relative"
      >
        <Link
          href="/dashboard/editor"
          className="flex items-center justify-between w-full bg-zinc-50 hover:bg-white text-zinc-950 rounded-xl px-5 py-3.5 font-medium text-sm transition-colors group"
        >
          <div className="flex items-center gap-2.5">
            <PenLine className="w-4 h-4" />
            <span>Draft a post</span>
          </div>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </motion.div>
    </motion.div>
  )
}
