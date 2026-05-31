'use client'

import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import Lottie from 'lottie-react'
import { useState, useEffect } from 'react'

interface EmptyStateProps {
  type: 'drafts' | 'scheduled' | 'published'
  onAction?: () => void
}

function DraftsIllustration() {
  const [animationData, setAnimationData] = useState<object | null>(null)

  useEffect(() => {
    fetch('/animations/ai-writing.json')
      .then((r) => r.json())
      .then(setAnimationData)
      .catch(() => null)
  }, [])

  if (!animationData) return <div style={{ width: 80, height: 80 }} />

  return <Lottie animationData={animationData} loop style={{ width: 80, height: 80 }} />
}

function ScheduledIllustration() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <motion.rect
        x="14" y="18" width="52" height="48" rx="6"
        fill="none" stroke="#3f3f46" strokeWidth="1.5"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      />
      <motion.line x1="14" y1="30" x2="66" y2="30" stroke="#3f3f46" strokeWidth="1.5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      />
      <motion.line x1="26" y1="14" x2="26" y2="24" stroke="#52525b" strokeWidth="1.5" strokeLinecap="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      />
      <motion.line x1="54" y1="14" x2="54" y2="24" stroke="#52525b" strokeWidth="1.5" strokeLinecap="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      />
      <motion.circle cx="40" cy="49" r="10" fill="none" stroke="#3f3f46" strokeWidth="1.5"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', delay: 0.5 }}
      />
      <motion.path d="M40 44v5l3 3" stroke="#71717a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.75 }}
      />
    </svg>
  )
}

function PublishedIllustration() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <motion.path
        d="M40 16 L52 32 L66 28 L56 44 L64 58 L40 52 L16 58 L24 44 L14 28 L28 32 Z"
        fill="none" stroke="#3f3f46" strokeWidth="1.5" strokeLinejoin="round"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      />
      <motion.path
        d="M30 40 L37 47 L52 32"
        fill="none" stroke="#71717a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.55 }}
      />
    </svg>
  )
}

const illustrations = {
  drafts: DraftsIllustration,
  scheduled: ScheduledIllustration,
  published: PublishedIllustration,
}

const copy = {
  drafts: {
    title: 'No drafts yet.',
    subtitle: 'Your ideas, half-formed. Start one.',
    action: 'Write a post',
  },
  scheduled: {
    title: 'Nothing scheduled.',
    subtitle: 'Queue your next post before the week starts.',
    action: null,
  },
  published: {
    title: 'Nothing published.',
    subtitle: 'Your first post is the hardest. Ship it.',
    action: null,
  },
}

export function EmptyState({ type, onAction }: EmptyStateProps) {
  const Illustration = illustrations[type]
  const { title, subtitle, action } = copy[type]

  return (
    <motion.div
      className="flex flex-col items-center justify-center gap-4 py-10 px-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      <Illustration />
      <div className="text-center space-y-1">
        <p className="text-zinc-400 text-sm font-medium">{title}</p>
        <p className="text-zinc-600 text-xs">{subtitle}</p>
      </div>
      {action && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="text-xs border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500">
          {action}
        </Button>
      )}
    </motion.div>
  )
}
