'use client'

import { PillSelector } from './pill-selector'
import type { Step7Answers } from '@/types/voice'

const GOAL_OPTIONS = [
  'Generate inbound leads',
  'Build my brand',
  'Attract investors',
  'Recruit a team',
  "Share what I'm building",
  'All of the above',
]

type Props = {
  value: Partial<Step7Answers>
  onChange: (v: Partial<Step7Answers>) => void
}

export function Step7Goal({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          What do you want LinkedIn to do for you?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          Pick one — what matters most right now.
        </p>
      </div>
      <PillSelector
        options={GOAL_OPTIONS}
        selected={value.goal ? [value.goal] : []}
        multiSelect={false}
        onChange={([goal]) => onChange({ ...value, goal: goal ?? '' })}
        showOtherInput={false}
      />
    </div>
  )
}
