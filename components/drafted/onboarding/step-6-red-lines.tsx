'use client'

import { PillSelector } from './pill-selector'
import type { Step6Answers } from '@/types/voice'

const CRINGE_OPTIONS = [
  'Corporate speak',
  'Humble-bragging',
  '"Excited to share"',
  'Vague inspiration',
  'Jargon',
  'Motivational quotes',
  'Overly formal',
]

type Props = {
  value: Partial<Step6Answers>
  onChange: (v: Partial<Step6Answers>) => void
}

export function Step6RedLines({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          What would make you cringe in your own post?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          The AI will never write this way.
        </p>
      </div>
      <PillSelector
        options={CRINGE_OPTIONS}
        selected={value.never_say ?? []}
        multiSelect
        onChange={(never_say) => onChange({ ...value, never_say })}
        otherValue={value.never_say_other ?? ''}
        onOtherChange={(never_say_other) => onChange({ ...value, never_say_other })}
        otherPlaceholder="Anything else that would feel off?"
      />
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-zinc-700">
          Anything else that would feel off?
        </label>
        <input
          type="text"
          value={value.never_say_other ?? ''}
          onChange={(e) => onChange({ ...value, never_say_other: e.target.value })}
          placeholder="e.g. Excessive emojis, long paragraph walls..."
          className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
        />
      </div>
    </div>
  )
}
