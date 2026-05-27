'use client'

import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { saveVoiceProfile } from '@/actions/voice'
import { WizardProgressBar } from './onboarding/wizard-progress-bar'
import { RightPanelPostPreview } from './onboarding/right-panel-post-preview'
import { Step0BusinessContext } from './onboarding/step-0-business-context'
import { Step1World } from './onboarding/step-1-world'
import { Step2Audience } from './onboarding/step-2-audience'
import { Step3Territory } from './onboarding/step-3-territory'
import { Step4Personality } from './onboarding/step-4-personality'
import { Step5VoiceText } from './onboarding/step-5-voice-text'
import { Step6RedLines } from './onboarding/step-6-red-lines'
import { Step7Goal } from './onboarding/step-7-goal'
import { Step8PastePosts } from './onboarding/step-8-paste-posts'
import { Step9BestPost } from './onboarding/step-9-best-post'
import { Step10Inspiration } from './onboarding/step-10-inspiration'
import type { VoiceAnswers } from '@/types/voice'

const TOTAL_STEPS = 11

// Steps that trigger a new AI post preview when navigating away from them
const AI_TRIGGER_STEPS = new Set([5, 6, 7, 8, 9])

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

      if (!response.body) return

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
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<VoiceAnswers>({})
  const [direction, setDirection] = useState<1 | -1>(1)
  const [isSaving, setIsSaving] = useState(false)

  const { text: completion, isLoading, stream } = useTextStream()

  const hasGenerated = completion.length > 0 || isLoading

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
    const nextStep = currentStep + 1
    setDirection(1)

    // Trigger AI generation when moving away from these steps
    if (AI_TRIGGER_STEPS.has(currentStep)) {
      triggerPreview(answers)
    }

    if (currentStep === 10) {
      setIsSaving(true)
      await saveVoiceProfile(answers)
      return
    }

    // Auto-skip step 9 if only 1 post was pasted
    if (nextStep === 9) {
      const posts = (answers.step8?.raw_posts ?? []).filter(Boolean)
      if (posts.length <= 1) {
        setCurrentStep(10)
        return
      }
    }

    setCurrentStep(nextStep)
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
      case 5:
        return !!(answers.step5?.personality_text?.trim())
      case 8:
        return (answers.step8?.raw_posts ?? []).some(Boolean)
      default:
        return true
    }
  }

  const slideVariants = {
    enter: (dir: number) => ({ x: dir * 40, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir * -40, opacity: 0 }),
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — light */}
      <div className="flex-1 flex flex-col px-8 py-10 lg:px-16 lg:py-14">
        <WizardProgressBar currentStep={currentStep} totalSteps={TOTAL_STEPS} />

        <div className="flex-1 flex flex-col justify-center mt-8 max-w-xl">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentStep}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeInOut' }}
            >
              {currentStep === 0 && (
                <Step0BusinessContext
                  value={answers.step0 ?? {}}
                  initialName={initialName}
                  onChange={(v) =>
                    updateAnswers('step0', v as VoiceAnswers['step0'])
                  }
                />
              )}
              {currentStep === 1 && (
                <Step1World
                  value={answers.step1 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step1', v as VoiceAnswers['step1'])
                  }
                />
              )}
              {currentStep === 2 && (
                <Step2Audience
                  value={answers.step2 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step2', v as VoiceAnswers['step2'])
                  }
                />
              )}
              {currentStep === 3 && (
                <Step3Territory
                  value={answers.step3 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step3', v as VoiceAnswers['step3'])
                  }
                />
              )}
              {currentStep === 4 && (
                <Step4Personality
                  value={answers.step4 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step4', v as VoiceAnswers['step4'])
                  }
                />
              )}
              {currentStep === 5 && (
                <Step5VoiceText
                  value={answers.step5 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step5', v as VoiceAnswers['step5'])
                  }
                />
              )}
              {currentStep === 6 && (
                <Step6RedLines
                  value={answers.step6 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step6', v as VoiceAnswers['step6'])
                  }
                />
              )}
              {currentStep === 7 && (
                <Step7Goal
                  value={answers.step7 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step7', v as VoiceAnswers['step7'])
                  }
                />
              )}
              {currentStep === 8 && (
                <Step8PastePosts
                  value={answers.step8 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step8', v as VoiceAnswers['step8'])
                  }
                />
              )}
              {currentStep === 9 && (
                <Step9BestPost
                  posts={answers.step8?.raw_posts ?? []}
                  value={answers.step9 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step9', v as VoiceAnswers['step9'])
                  }
                />
              )}
              {currentStep === 10 && (
                <Step10Inspiration
                  value={answers.step10 ?? {}}
                  onChange={(v) =>
                    updateAnswers('step10', v as VoiceAnswers['step10'])
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-10">
          {currentStep > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors"
            >
              ← Back
            </button>
          ) : (
            <div />
          )}

          {currentStep === 10 ? (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleNext}
                className="text-sm text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                We'll skip this for now →
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={isSaving}
                className="px-6 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                {isSaving ? 'Saving…' : 'Finish →'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              disabled={!canProceed()}
              className="px-6 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          )}
        </div>
      </div>

      {/* Right panel — dark */}
      <div className="hidden lg:flex flex-col w-105 xl:w-120 bg-zinc-950 border-l border-zinc-800 sticky top-0 h-screen overflow-hidden">
        <RightPanelPostPreview
          isGenerating={isLoading}
          post={completion}
          hasGenerated={hasGenerated}
        />
      </div>
    </div>
  )
}
