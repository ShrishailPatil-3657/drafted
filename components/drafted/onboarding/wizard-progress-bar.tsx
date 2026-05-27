'use client'

import { motion } from 'framer-motion'

type WizardProgressBarProps = {
  currentStep: number
  totalSteps: number
}

export function WizardProgressBar({ currentStep, totalSteps }: WizardProgressBarProps) {
  const progress = Math.round(((currentStep + 1) / totalSteps) * 100)

  return (
    <div className="w-full space-y-1.5">
      <div className="h-[2px] w-full bg-zinc-200 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-zinc-900 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
        />
      </div>
      <p className="text-xs text-zinc-400 text-right">
        Step {currentStep + 1} of {totalSteps}
      </p>
    </div>
  )
}
