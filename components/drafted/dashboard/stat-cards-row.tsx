'use client'

import { motion } from 'framer-motion'
import { FileText, Calendar, Send, Link2 } from 'lucide-react'
import { StatCard } from './stat-card'
import type { Post } from './post-card'

interface StatCardsRowProps {
  posts: Post[]
}

export function StatCardsRow({ posts }: StatCardsRowProps) {
  const thisMonth = posts.filter((p) => {
    const created = new Date(p.createdAt)
    const now = new Date()
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear()
  }).length

  const drafts = posts.filter((p) => p.status === 'draft').length
  const scheduled = posts.filter((p) => p.status === 'scheduled').length

  const scheduledNext = posts
    .filter((p) => p.status === 'scheduled' && p.scheduledAt)
    .sort((a, b) => new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime())[0]

  const scheduledSubtitle = scheduledNext
    ? `next: ${new Date(scheduledNext.scheduledAt!).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}`
    : scheduled === 0 ? 'nothing queued' : `${scheduled} queued`

  return (
    <motion.div
      className="grid grid-cols-4 gap-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      <StatCard
        title="Posts this month"
        value={thisMonth}
        subtitle={thisMonth === 0 ? 'start writing' : thisMonth === 1 ? '1 down, more to go' : 'keep it up'}
        icon={Send}
      />
      <StatCard
        title="Drafts"
        value={drafts}
        subtitle={drafts === 0 ? 'nothing in progress' : drafts === 1 ? '1 in progress' : `${drafts} in progress`}
        icon={FileText}
      />
      <StatCard
        title="Scheduled"
        value={scheduled}
        subtitle={scheduledSubtitle}
        icon={Calendar}
      />
      <StatCard
        title="LinkedIn reach"
        value="——"
        icon={Link2}
        locked
        lockedLabel="Connect LinkedIn"
      />
    </motion.div>
  )
}
