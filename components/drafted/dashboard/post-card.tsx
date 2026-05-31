'use client'

import { motion } from 'framer-motion'
import { MoreHorizontal, Pencil, Calendar, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type PostStatus = 'draft' | 'scheduled' | 'published'

export interface Post {
  id: string
  content: string
  status: PostStatus
  scheduledAt?: string | null
  publishedAt?: string | null
  createdAt: string
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return 'yesterday'
  return `${diffDays} days ago`
}

function formatScheduledTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffHours / 24)

  if (diffHours < 1) return 'in < 1 hour'
  if (diffHours < 24) return `in ${diffHours}h`
  if (diffDays === 1) return `tomorrow ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

const statusBadge: Record<PostStatus, { label: string; className: string }> = {
  draft: {
    label: 'Draft',
    className: 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-800',
  },
  scheduled: {
    label: 'Scheduled',
    className: 'bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/10',
  },
  published: {
    label: 'Published',
    className: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/10',
  },
}

interface PostCardProps {
  post: Post
  index: number
}

export function PostCard({ post, index }: PostCardProps) {
  const badge = statusBadge[post.status]
  const snippet = post.content.slice(0, 110).trim() + (post.content.length > 110 ? '…' : '')

  const timestamp =
    post.status === 'scheduled' && post.scheduledAt
      ? formatScheduledTime(post.scheduledAt)
      : post.status === 'published' && post.publishedAt
        ? formatRelativeTime(post.publishedAt)
        : formatRelativeTime(post.createdAt)

  return (
    <motion.div
      layout
      layoutId={`post-${post.id}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="group relative bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 hover:bg-zinc-900/80 transition-colors cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-zinc-300 text-sm leading-relaxed flex-1 min-w-0">{snippet}</p>
        <DropdownMenu>
          <DropdownMenuTrigger className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 shrink-0">
            <MoreHorizontal className="w-4 h-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800 text-zinc-300 min-w-35">
            <DropdownMenuItem className="gap-2 hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer">
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </DropdownMenuItem>
            {post.status === 'draft' && (
              <DropdownMenuItem className="gap-2 hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer">
                <Calendar className="w-3.5 h-3.5" />
                Schedule
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="gap-2 hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer text-red-400 focus:text-red-400">
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-center justify-between mt-3">
        <Badge className={badge.className + ' text-[10px] px-2 py-0.5 font-normal'}>
          {badge.label}
        </Badge>
        <span className="text-zinc-600 text-xs">{timestamp}</span>
      </div>
    </motion.div>
  )
}
