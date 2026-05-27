'use client'

import { PillSelector } from './pill-selector'
import type { Step3Answers } from '@/types/voice'

const TOPIC_OPTIONS = [
  'Product building',
  'GTM & growth',
  'Fundraising',
  'Leadership',
  'Technical',
  'Operations',
  'Personal journey',
  'Industry insights',
]

type Props = {
  value: Partial<Step3Answers>
  onChange: (v: Partial<Step3Answers>) => void
}

export function Step3Territory({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          What do you own?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          What could you talk about for hours?
        </p>
      </div>
      <PillSelector
        options={TOPIC_OPTIONS}
        selected={value.topics ?? []}
        multiSelect
        onChange={(topics) => onChange({ ...value, topics })}
        showOtherInput={false}
      />
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-zinc-700">
          Anything the list missed?
        </label>
        <input
          type="text"
          value={value.topics_other ?? ''}
          onChange={(e) => onChange({ ...value, topics_other: e.target.value })}
          placeholder="e.g. Community building, pricing strategy..."
          className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
        />
      </div>
    </div>
  )
}
