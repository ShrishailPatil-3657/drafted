'use client'

import { cn } from '@/lib/utils'
import type { Step9Answers } from '@/types/voice'

type Props = {
  posts: string[]
  value: Partial<Step9Answers>
  onChange: (v: Partial<Step9Answers>) => void
}

export function Step9BestPost({ posts, value, onChange }: Props) {
  const validPosts = posts.filter(Boolean)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Which one sounds most like you?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          Pick the one that feels most authentic.
        </p>
      </div>
      <div className="space-y-3">
        {validPosts.map((post, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onChange({ selected_post_index: i })}
            className={cn(
              'w-full text-left px-5 py-4 rounded-2xl border text-sm leading-relaxed transition-all duration-150',
              value.selected_post_index === i
                ? 'border-zinc-900 bg-zinc-50 text-zinc-900'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
            )}
          >
            <p className="line-clamp-4">{post}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
