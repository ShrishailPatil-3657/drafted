'use client'

import { PillSelector } from './pill-selector'
import type { Step4Answers } from '@/types/voice'

const TONE_OPTIONS = [
  'Direct & punchy',
  'Contrarian',
  'Storyteller',
  'Data-driven',
  'Tactical & practical',
  'Inspirational',
  'Casual & conversational',
  'Polished',
]

type Props = {
  value: Partial<Step4Answers>
  onChange: (v: Partial<Step4Answers>) => void
}

export function Step4Personality({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          How do you want to come across?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          Pick 2–3 that feel most like you.
        </p>
      </div>
      <PillSelector
        options={TONE_OPTIONS}
        selected={value.tone ?? []}
        multiSelect
        onChange={(tone) => onChange({ ...value, tone })}
        otherPlaceholder="Your style..."
      />
    </div>
  )
}
