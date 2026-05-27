'use client'

import { motion, AnimatePresence } from 'framer-motion'
import type { Step8Answers } from '@/types/voice'

type Props = {
  value: Partial<Step8Answers>
  onChange: (v: Partial<Step8Answers>) => void
}

export function Step8PastePosts({ value, onChange }: Props) {
  const posts = value.raw_posts ?? ['', '', '']

  function updatePost(index: number, text: string) {
    const updated = [...posts]
    updated[index] = text
    onChange({ ...value, raw_posts: updated })
  }

  function addPost() {
    if (posts.length < 5) {
      onChange({ ...value, raw_posts: [...posts, ''] })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Paste posts you've written.
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          Good ones, bad ones — doesn't matter. We're reading your voice, not grading your content.
        </p>
      </div>
      <div className="space-y-4">
        <AnimatePresence initial={false}>
          {posts.map((post, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <textarea
                value={post}
                onChange={(e) => updatePost(i, e.target.value)}
                rows={4}
                placeholder={`Post ${i + 1}${i === 0 ? ' (required)' : ' (optional)'}…`}
                className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors resize-none leading-relaxed"
              />
            </motion.div>
          ))}
        </AnimatePresence>
        {posts.length < 5 && (
          <button
            type="button"
            onClick={addPost}
            className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors flex items-center gap-1.5"
          >
            <span className="text-base leading-none">+</span> Add another post
          </button>
        )}
      </div>
    </div>
  )
}
