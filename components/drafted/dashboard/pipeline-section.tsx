'use client'

import { motion } from 'framer-motion'
import { PipelineColumn } from './pipeline-column'
import type { Post } from './post-card'

interface PipelineSectionProps {
  posts: Post[]
}

export function PipelineSection({ posts }: PipelineSectionProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-zinc-300 text-base font-medium font-display">Content pipeline</h2>
        <span className="text-zinc-600 text-xs">{posts.length} total</span>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <PipelineColumn status="draft" posts={posts} />
        <PipelineColumn status="scheduled" posts={posts} />
        <PipelineColumn status="published" posts={posts} />
      </div>
    </motion.section>
  )
}
