'use client'

import { motion, AnimatePresence } from 'framer-motion'

const EASE_OUT_QUART = [0.25, 1, 0.5, 1] as [number, number, number, number]
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as [number, number, number, number]

type WizardProgressBarProps = {
  currentStep: number
  totalSteps: number
}

export function WizardProgressBar({ currentStep, totalSteps }: WizardProgressBarProps) {
  const progress = Math.round(((currentStep + 1) / totalSteps) * 100)

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center">
        <div className="flex items-center gap-0.5 text-xs text-zinc-400 dark:text-zinc-500 font-medium tabular-nums">
          {/* digit flip — only the number morphs, the "/11" stays still */}
          <div className="relative h-3.5 w-5 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={currentStep}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={{ duration: 0.18, ease: EASE_OUT_QUART }}
                className="absolute inset-x-0 text-center leading-3.5"
              >
                {currentStep + 1}
              </motion.span>
            </AnimatePresence>
          </div>
          <span>/ {totalSteps}</span>
        </div>
      </div>
      <div className="h-0.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-zinc-900 dark:bg-zinc-100 rounded-full"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
        />
      </div>
    </div>
  )
}
