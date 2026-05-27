'use client'

import { PillSelector } from './pill-selector'
import type { Step1Answers } from '@/types/voice'

const INDUSTRY_OPTIONS = [
  'B2B SaaS',
  'D2C',
  'Dev Tools',
  'FinTech',
  'HealthTech',
  'AI',
  'Agency',
  'Services',
]
const STAGE_OPTIONS = ['Pre-launch', 'Early-stage', 'Growth', 'Scaling']

type Props = {
  value: Partial<Step1Answers>
  onChange: (v: Partial<Step1Answers>) => void
}

export function Step1World({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          What's your founder world?
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">Pick everything that fits.</p>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-zinc-700">Industry</p>
        <PillSelector
          options={INDUSTRY_OPTIONS}
          selected={value.industry ?? []}
          multiSelect
          onChange={(industry) => onChange({ ...value, industry })}
          otherPlaceholder="Your industry..."
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-zinc-700">Stage</p>
        <PillSelector
          options={STAGE_OPTIONS}
          selected={value.stage ? [value.stage] : []}
          multiSelect={false}
          onChange={([stage]) => onChange({ ...value, stage: stage ?? '' })}
          showOtherInput={false}
        />
      </div>
    </div>
  )
}
