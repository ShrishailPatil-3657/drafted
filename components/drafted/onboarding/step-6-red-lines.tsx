'use client'

import { PillSelector } from './pill-selector'
import type { Step3Answers } from '@/types/voice'

const CRINGE_OPTIONS = [
  'Corporate language — e.g. "leverage synergies"',
  'Performative gratitude — e.g. "Humbled and honored"',
  'Vague inspiration — e.g. "Success is a mindset"',
  'Excessive emojis',
  'Hype and buzzwords',
  'Overly formal tone',
  'Humble-bragging',
  'Motivational quotes',
]

type Props = {
  value: Partial<Step3Answers>
  onChange: (v: Partial<Step3Answers>) => void
}

export function Step6RedLines({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-zinc-400 uppercase tracking-[0.08em] mb-1">Your boundaries</p>
        <h2 className="font-display text-[1.75rem] font-semibold text-zinc-900 tracking-tight leading-[1.2]">
          What would you instantly delete from a draft?
        </h2>
        <p className="text-zinc-500 text-base leading-relaxed mt-2">
          The AI will avoid these in every post it generates for you.
        </p>
      </div>
      <PillSelector
        options={CRINGE_OPTIONS}
        selected={value.never_say ?? []}
        multiSelect
        showOtherInput={false}
        onChange={(never_say) => onChange({ ...value, never_say })}
      />
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-zinc-700">
          Anything else to avoid?{' '}
          <span className="text-zinc-400 font-normal">(optional)</span>
        </label>
        <input
          type="text"
          value={value.never_say_other ?? ''}
          onChange={(e) => onChange({ ...value, never_say_other: e.target.value })}
          placeholder="e.g. Long multi-part threads, all-caps for emphasis…"
          className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
        />
      </div>
    </div>
  )
}
