'use client'

import type { Step5Answers } from '@/types/voice'

type Props = {
  value: Partial<Step5Answers>
  onChange: (v: Partial<Step5Answers>) => void
}

export function Step5VoiceText({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          How do you actually talk?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          Don't polish it. Think coffee chat, not pitch deck. 2–3 sentences.
        </p>
      </div>
      <textarea
        value={value.personality_text ?? ''}
        onChange={(e) => onChange({ ...value, personality_text: e.target.value })}
        rows={5}
        placeholder="I'm pretty blunt. I hate when founders pretend everything is going great. I like to share the real numbers and what I actually learned…"
        className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors resize-none leading-relaxed"
      />
      <p className="text-xs text-zinc-400">
        This is the highest-signal input we have. The more real, the better.
      </p>
    </div>
  )
}
