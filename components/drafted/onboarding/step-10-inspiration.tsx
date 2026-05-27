'use client'

import type { Step10Answers } from '@/types/voice'

type Props = {
  value: Partial<Step10Answers>
  onChange: (v: Partial<Step10Answers>) => void
}

export function Step10Inspiration({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Any post you admire?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          Paste a post from someone whose writing style you respect — competitor, thought leader, anyone.
        </p>
      </div>
      <textarea
        value={value.reference_post ?? ''}
        onChange={(e) =>
          onChange({ ...value, reference_post: e.target.value || null })
        }
        rows={6}
        placeholder="Paste the post here…"
        className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors resize-none leading-relaxed"
      />
    </div>
  )
}
