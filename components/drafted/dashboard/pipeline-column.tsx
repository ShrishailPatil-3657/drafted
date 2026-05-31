'use client'

import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { PostCard, type Post, type PostStatus } from './post-card'
import { EmptyState } from './empty-state'
import { useRouter } from 'next/navigation'

interface PipelineColumnProps {
  status: PostStatus
  posts: Post[]
}

const columnMeta: Record<PostStatus, { label: string; emptyType: 'drafts' | 'scheduled' | 'published' }> = {
  draft: { label: 'Drafts', emptyType: 'drafts' },
  scheduled: { label: 'Scheduled', emptyType: 'scheduled' },
  published: { label: 'Published', emptyType: 'published' },
}

export function PipelineColumn({ status, posts }: PipelineColumnProps) {
  const router = useRouter()
  const { label, emptyType } = columnMeta[status]
  const filtered = posts.filter((p) => p.status === status)

  return (
    <div className="flex flex-col gap-3 min-w-0">
      <div className="flex items-center gap-2 px-1">
        <span className="text-zinc-400 text-sm font-medium">{label}</span>
        <Badge className="bg-zinc-800 text-zinc-500 border border-zinc-700 hover:bg-zinc-800 text-[10px] px-1.5 py-0 font-normal tabular-nums">
          {filtered.length}
        </Badge>
      </div>

      <div className="flex flex-col gap-2 min-h-[280px]">
        {filtered.length === 0 ? (
          <motion.div
            className="bg-zinc-900/30 border border-dashed border-zinc-800 rounded-xl flex-1 min-h-[280px] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            <EmptyState
              type={emptyType}
              onAction={status === 'draft' ? () => router.push('/dashboard/editor') : undefined}
            />
          </motion.div>
        ) : (
          filtered.map((post, i) => (
            <PostCard key={post.id} post={post} index={i} />
          ))
        )}
      </div>
    </div>
  )
}
