'use client'

import { PillSelector } from './pill-selector'
import type { Step1Answers } from '@/types/voice'

const AUDIENCE_OPTIONS = [
  'Founders & CEOs',
  'Enterprise buyers',
  'SMB buyers',
  'Investors',
  'Developers',
  'Future team members',
]

const GOAL_OPTIONS = [
  'Generate inbound leads',
  'Build my personal brand',
  'Attract investors',
  'Recruit talent',
  'Document the journey',
]

type Props = {
  value: Partial<Step1Answers>
  onChange: (v: Partial<Step1Answers>) => void
}

export function Step1AudienceGoal({ value, onChange }: Props) {
  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.08em] mb-1">Your audience & goal</p>
        <h2 className="font-display text-[1.75rem] font-semibold text-zinc-900 dark:text-zinc-50 tracking-tight leading-[1.2]">
          Who are you writing for, and what do you want?
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400 text-base leading-relaxed mt-2">
          Select what applies. You can update this any time.
        </p>
      </div>

      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Who are you writing for?</p>
          <PillSelector
            options={AUDIENCE_OPTIONS}
            selected={value.audience ?? []}
            multiSelect
            showOtherInput={false}
            onChange={(audience) => onChange({ ...value, audience })}
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">What do you want LinkedIn to do for you?</p>
          <PillSelector
            options={GOAL_OPTIONS}
            selected={value.goal ? [value.goal] : []}
            multiSelect={false}
            showOtherInput={false}
            onChange={([goal]) => onChange({ ...value, goal: goal ?? '' })}
          />
        </div>
      </div>
    </div>
  )
}
