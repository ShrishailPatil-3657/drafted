'use client'

import { PillSelector } from './pill-selector'
import type { Step2Answers } from '@/types/voice'

const AUDIENCE_OPTIONS = [
  'Founders & CEOs',
  'Enterprise buyers',
  'SMB buyers',
  'Investors',
  'Developers',
  'Early employees',
]

type Props = {
  value: Partial<Step2Answers>
  onChange: (v: Partial<Step2Answers>) => void
}

export function Step2Audience({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Who do you want reading your posts?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">Pick all that apply.</p>
      </div>
      <PillSelector
        options={AUDIENCE_OPTIONS}
        selected={value.audience ?? []}
        multiSelect
        onChange={(audience) => onChange({ ...value, audience })}
        otherPlaceholder="Another audience..."
      />
    </div>
  )
}
