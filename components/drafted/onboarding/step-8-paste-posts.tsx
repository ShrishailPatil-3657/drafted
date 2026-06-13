'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { PillSelector } from './pill-selector'
import type { Step4Answers } from '@/types/voice'

const LENGTH_OPTIONS = [
  'Concise — under 150 words',
  'Standard — 150–300 words',
  'Long-form — 300+ words',
]

type Props = {
  value: Partial<Step4Answers>
  onChange: (v: Partial<Step4Answers>) => void
}

const lengthMap: Record<string, Step4Answers['post_length']> = {
  'Concise — under 150 words': 'concise',
  'Standard — 150–300 words': 'standard',
  'Long-form — 300+ words': 'long-form',
}

const lengthReverseMap: Record<Step4Answers['post_length'], string> = {
  concise: 'Concise — under 150 words',
  standard: 'Standard — 150–300 words',
  'long-form': 'Long-form — 300+ words',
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

  const selectedLengthLabel = value.post_length ? [lengthReverseMap[value.post_length]] : []

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.08em] mb-1">Your writing & preferences</p>
        <h2 className="font-display text-[1.75rem] font-semibold text-zinc-900 dark:text-zinc-50 tracking-tight leading-[1.2]">
          Share examples of your writing.
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400 text-base leading-relaxed mt-2">
          Good ones, bad ones — doesn&rsquo;t matter. We&rsquo;re reading your voice, not grading your content.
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
                placeholder={`Post ${i + 1}…`}
                className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 transition-colors resize-none leading-relaxed"
              />
            </motion.div>
          ))}
        </AnimatePresence>
        {posts.length < 5 && (
          <button
            type="button"
            onClick={addPost}
            className="text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors flex items-center gap-1.5"
          >
            <span className="text-base leading-none">+</span> Add another post
          </button>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Preferred post length{' '}
          <span className="text-zinc-400 dark:text-zinc-500 font-normal">(optional)</span>
        </p>
        <PillSelector
          options={LENGTH_OPTIONS}
          selected={selectedLengthLabel}
          multiSelect={false}
          showOtherInput={false}
          onChange={([label]) => {
            const postLength = label ? lengthMap[label] : undefined
            onChange({ ...value, post_length: postLength })
          }}
        />
      </div>
    </div>
  )
}
