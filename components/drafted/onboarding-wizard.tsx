'use client'

import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion'
import { saveVoiceProfile } from '@/actions/voice'
import { WizardProgressBar } from './onboarding/wizard-progress-bar'
import { RightPanelPostPreview } from './onboarding/right-panel-post-preview'
import { Step0BusinessContext } from './onboarding/step-0-business-context'
import { Step1AudienceGoal } from './onboarding/step-1-audience-goal'
import { Step2Voice } from './onboarding/step-2-voice'
import { Step6RedLines } from './onboarding/step-6-red-lines'
import { Step8PastePosts } from './onboarding/step-8-paste-posts'
import { usePersistedWizardState } from '@/hooks/use-persisted-wizard-state'
import type { VoiceAnswers } from '@/types/voice'

const TOTAL_STEPS = 5

// Steps that trigger a new AI post preview when navigating away from them
const AI_TRIGGER_STEPS = new Set([2, 3, 4])

function useTextStream() {
  const [text, setText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const stream = useCallback(async (body: object) => {
    if (abortRef.current) abortRef.current.abort()
    abortRef.current = new AbortController()

    setIsLoading(true)
    setText('')

    try {
      const response = await fetch('/api/voice/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: abortRef.current.signal,
      })

      if (!response.ok || !response.body) return

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        setText((prev) => prev + decoder.decode(value, { stream: true }))
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Stream error:', error)
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  return { text, isLoading, stream }
}

type Props = {
  initialName: string
}

export function OnboardingWizard({ initialName }: Props) {
  const { currentStep, setCurrentStep, answers, setAnswers, clearStorage } =
    usePersistedWizardState(initialName)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const { text: completion, isLoading, stream } = useTextStream()

  const hasGenerated = completion.length > 0 || isLoading
  const hasPostSample = (answers.step4?.raw_posts ?? []).some((p) => p.trim())

  const triggerPreview = useCallback(
    (stepAnswers: VoiceAnswers) => {
      stream({ answers: stepAnswers })
    },
    [stream]
  )

  function updateAnswers<K extends keyof VoiceAnswers>(key: K, value: VoiceAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  async function handleNext() {
    setDirection(1)

    // Trigger AI generation when moving away from these steps
    if (AI_TRIGGER_STEPS.has(currentStep)) {
      triggerPreview(answers)
    }

    // Last step — save and redirect
    if (currentStep === TOTAL_STEPS - 1) {
      setIsSaving(true)
      setSaveError(null)
      clearStorage()
      const result = await saveVoiceProfile(answers)
      if (result && !result.success) {
        setIsSaving(false)
        setSaveError(result.error ?? 'Something went wrong. Try again.')
        return
      }
      return
    }

    setCurrentStep((prev) => prev + 1)
  }

  function handleBack() {
    if (currentStep === 0) return
    setDirection(-1)
    setCurrentStep((prev) => prev - 1)
  }

  function canProceed(): boolean {
    switch (currentStep) {
      case 0:
        return !!(
          answers.step0?.name &&
          answers.step0?.role &&
          answers.step0?.company &&
          answers.step0?.description
        )
      case 2:
        return !!(answers.step2?.voice_text?.trim())
      default:
        return true
    }
  }

  const expoOut = [0.16, 1, 0.3, 1] as [number, number, number, number]
  const quartOut = [0.25, 1, 0.5, 1] as [number, number, number, number]

  // Magnetic Next button
  const nextBtnRef = useRef<HTMLButtonElement>(null)
  const magnetX = useMotionValue(0)
  const magnetY = useMotionValue(0)
  const springX = useSpring(magnetX, { stiffness: 280, damping: 18 })
  const springY = useSpring(magnetY, { stiffness: 280, damping: 18 })

  function handleNavMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const btn = nextBtnRef.current
    if (!btn || !canProceed()) { magnetX.set(0); magnetY.set(0); return }
    const rect = btn.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = e.clientX - cx
    const dy = e.clientY - cy
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < 90) {
      const pull = (1 - dist / 90) * 5
      magnetX.set((dx / Math.max(dist, 1)) * pull)
      magnetY.set((dy / Math.max(dist, 1)) * pull)
    } else {
      magnetX.set(0)
      magnetY.set(0)
    }
  }

  function handleNavMouseLeave() {
    magnetX.set(0)
    magnetY.set(0)
  }

  const slideVariants = {
    enter: (dir: number) => ({ x: dir * 36, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir * -36, opacity: 0 }),
  }

  const isLastStep = currentStep === TOTAL_STEPS - 1

  return (
    <div className="min-h-screen bg-[#e8e8e8] flex items-center justify-center p-6 lg:p-10">
      {/* Levitating card */}
      <div
        className="w-full max-w-240 rounded-[28px] overflow-hidden flex min-h-145 shadow-[0_24px_80px_rgba(0,0,0,0.14),0_8px_24px_rgba(0,0,0,0.08)]"
      >
        {/* Left panel — white */}
        <div className="flex-1 min-w-0 bg-white flex flex-col px-10 py-10 lg:px-12 lg:py-12">
          <WizardProgressBar currentStep={currentStep} totalSteps={TOTAL_STEPS} />

          <div className="flex-1 flex flex-col justify-center mt-8 max-w-100">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentStep}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: expoOut }}
              >
                {currentStep === 0 && (
                  <Step0BusinessContext
                    value={answers.step0 ?? {}}
                    initialName={initialName}
                    onChange={(v) => updateAnswers('step0', v as VoiceAnswers['step0'])}
                  />
                )}
                {currentStep === 1 && (
                  <Step1AudienceGoal
                    value={answers.step1 ?? {}}
                    onChange={(v) => updateAnswers('step1', v as VoiceAnswers['step1'])}
                  />
                )}
                {currentStep === 2 && (
                  <Step2Voice
                    value={answers.step2 ?? {}}
                    onChange={(v) => updateAnswers('step2', v as VoiceAnswers['step2'])}
                  />
                )}
                {currentStep === 3 && (
                  <Step6RedLines
                    value={answers.step3 ?? {}}
                    onChange={(v) => updateAnswers('step3', v as VoiceAnswers['step3'])}
                  />
                )}
                {currentStep === 4 && (
                  <Step8PastePosts
                    value={answers.step4 ?? {}}
                    onChange={(v) => {
                      const updated = v as VoiceAnswers['step4']
                      updateAnswers('step4', updated)
                      if (updated?.post_length && updated.post_length !== answers.step4?.post_length) {
                        triggerPreview({ ...answers, step4: updated })
                      }
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation */}
          <div
            className="flex items-center justify-between mt-10"
            onMouseMove={handleNavMouseMove}
            onMouseLeave={handleNavMouseLeave}
          >
            {currentStep > 0 ? (
              <motion.button
                type="button"
                onClick={handleBack}
                whileTap={{ scale: 0.94 }}
                transition={{ duration: 0.1 }}
                className="text-sm text-zinc-400 hover:text-zinc-700 transition-colors"
              >
                ← Back
              </motion.button>
            ) : (
              <div />
            )}

            <div className="flex flex-col items-end gap-2">
              {isLastStep && saveError && (
                <p className="text-red-500 text-xs">{saveError}</p>
              )}
              <motion.button
                ref={nextBtnRef}
                type="button"
                onClick={handleNext}
                disabled={!canProceed() || isSaving}
                style={isLastStep ? {} : { x: springX, y: springY }}
                animate={{ opacity: canProceed() && !isSaving ? 1 : 0.4 }}
                whileTap={canProceed() && !isSaving ? { scale: 0.97 } : {}}
                transition={{ opacity: { duration: 0.2, ease: quartOut }, scale: { duration: 0.1 } }}
                className="px-7 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-full hover:bg-zinc-800 transition-colors disabled:cursor-not-allowed"
              >
                {isLastStep
                  ? isSaving
                    ? 'Saving…'
                    : 'Finish →'
                  : 'Next →'}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Right panel — dark */}
        <div className="hidden lg:flex flex-col w-110 shrink-0 bg-zinc-950">
          <RightPanelPostPreview
            isGenerating={isLoading}
            post={completion}
            hasGenerated={hasGenerated}
            hasPostSample={hasPostSample}
          />
        </div>
      </div>
    </div>
  )
}
