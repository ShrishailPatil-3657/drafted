'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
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

const RED_LINE_WORDS: Record<string, string[]> = {
  'Corporate language': ['leverage', 'utilize', 'synergy', 'paradigm', 'ecosystem', 'robust', 'streamline'],
  'Performative gratitude': ['excited to share', 'thrilled to announce', 'honored to', 'pleased to'],
  'Vague inspiration': ['journey', 'empower', 'believe in', 'make a difference', 'change the world'],
  'Hype and buzzwords': ['game-changer', 'revolutionary', 'cutting-edge', 'disruptive', 'next-level', 'unlock'],
  'Overly formal tone': ['Furthermore', 'Moreover', 'In conclusion', 'It is worth noting', 'It should be noted'],
  'Motivational quotes': ['success is', 'failure is', 'dream big'],
  'Humble-bragging': ['humbled by', 'grateful to announce', 'proud to share'],
}

function getStrikethroughWords(neverSay: string[]): string[] {
  const words: string[] = []
  for (const category of neverSay) {
    const matches = RED_LINE_WORDS[category]
    if (matches) words.push(...matches)
  }
  return words
}

function useTextStream(url: string) {
  const [text, setText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const stream = useCallback(
    async (body: object) => {
      if (abortRef.current) abortRef.current.abort()
      abortRef.current = new AbortController()

      setIsLoading(true)
      setText('')

      try {
        const response = await fetch(url, {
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
    },
    [url]
  )

  return { text, setText, isLoading, stream }
}

type Props = {
  initialName: string
}

export function OnboardingWizard({ initialName }: Props) {
  const router = useRouter()
  const { currentStep, setCurrentStep, answers, setAnswers, clearStorage } =
    usePersistedWizardState(initialName)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isFinishing, setIsFinishing] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [countdown, setCountdown] = useState(8)
  // Where to send the user once onboarding is saved: into the app if they have
  // access, otherwise to pricing to start their trial (onboard-first flow).
  const [destination, setDestination] = useState('/dashboard')

  const { text: completion, setText: setCompletion, isLoading, stream: streamPreview } = useTextStream('/api/voice/preview')
  const { text: refinement, isLoading: isRefineLoading, stream: streamRefine } = useTextStream('/api/voice/refine')

  const [activePost, setActivePost] = useState('')
  const [postBeforeRefinement, setPostBeforeRefinement] = useState('')
  const [strikethroughWords, setStrikethroughWords] = useState<string[]>([])
  const [isRefining, setIsRefining] = useState(false)

  // Sync the streaming AI completion/refinement into local editor state as it
  // arrives. This bridges an external stream into React state, so setState here
  // is intended.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isRefining) setActivePost(completion)
  }, [completion, isRefining])

  useEffect(() => {
    if (!isRefineLoading && isRefining) {
      if (refinement) {
        setActivePost(refinement)
        setCompletion(refinement)
      }
      setPostBeforeRefinement('')
      setStrikethroughWords([])
      setIsRefining(false)
    }
  }, [isRefineLoading, isRefining, refinement, setCompletion])
  /* eslint-enable react-hooks/set-state-in-effect */

  const hasGenerated = activePost.length > 0 || isLoading || isRefining
  const hasPostSample = (answers.step4?.raw_posts ?? []).some((p) => p.trim())
  const hasPostLength = !!(answers.step4?.post_length)

  // Length-aware refinement — fires when post_length is chosen on step 4
  const lastTriggeredLengthRef = useRef<string | null>(null)
  useEffect(() => {
    const postLength = answers.step4?.post_length
    if (!postLength || !activePost || isLoading || isRefining) return
    if (lastTriggeredLengthRef.current === postLength) return
    lastTriggeredLengthRef.current = postLength
    setIsRefining(true)
    setPostBeforeRefinement(activePost)
    streamRefine({ currentPost: activePost, answers })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers.step4?.post_length, activePost, isLoading, isRefining])

  useEffect(() => {
    if (!isSaved) return
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [isSaved])

  useEffect(() => {
    if (isSaved && countdown === 0) {
      router.push(destination)
    }
  }, [isSaved, countdown, router, destination])

  function handleContinue() {
    router.push(destination)
  }

  // Reactive message
  const [reactiveMessage, setReactiveMessage] = useState('')
  const [isLoadingMessage, setIsLoadingMessage] = useState(true)
  const messageDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchReactiveMessage = useCallback(async (step: number, currentAnswers: typeof answers) => {
    setIsLoadingMessage(true)
    try {
      const res = await fetch('/api/voice/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step, answers: currentAnswers }),
      })
      if (!res.ok) return
      const data = (await res.json()) as { message: string }
      if (data.message) setReactiveMessage(data.message)
    } catch {
      // keep previous message on error
    } finally {
      setIsLoadingMessage(false)
    }
  }, [])

  useEffect(() => {
    // Kick off the reactive-message fetch when the step changes; the loading
    // flag is set intentionally as this effect starts an async side effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoadingMessage(true)
    fetchReactiveMessage(currentStep, answers)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep])

  useEffect(() => {
    if (messageDebounceRef.current) clearTimeout(messageDebounceRef.current)
    const delay =
      currentStep === 0 ? 600 :
      currentStep === 2 ? 900 :
      currentStep === 3 ? 400 : 0
    if (delay === 0) return
    messageDebounceRef.current = setTimeout(() => {
      fetchReactiveMessage(currentStep, answers)
    }, delay)
    return () => { if (messageDebounceRef.current) clearTimeout(messageDebounceRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers.step0?.name, answers.step0?.role, answers.step2?.voice_text, answers.step3?.never_say])

  function updateAnswers<K extends keyof VoiceAnswers>(key: K, value: VoiceAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  async function handleNext() {
    setDirection(1)

    if (currentStep === 2) {
      streamPreview({ answers })
    } else if (currentStep === 3 && activePost) {
      const neverSay = answers.step3?.never_say ?? []
      setPostBeforeRefinement(activePost)
      setStrikethroughWords(getStrikethroughWords(neverSay))
      setIsRefining(true)
      streamRefine({ currentPost: activePost, answers })
    }

    if (currentStep === TOTAL_STEPS - 1) {
      setIsFinishing(true)
      setSaveError(null)
      await new Promise((r) => setTimeout(r, 400))
      setIsSaving(true)
      clearStorage()
      const result = await saveVoiceProfile(answers)
      if (result && !result.success) {
        setIsFinishing(false)
        setIsSaving(false)
        setSaveError(result.error ?? 'Something went wrong. Try again.')
        return
      }
      setDestination(result?.hasAccess ? '/dashboard' : '/pricing?start=trial')
      setIsSaving(false)
      setIsSaved(true)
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
      case 4:
        return hasPostLength && hasGenerated && !isLoading && !isRefining
      default:
        return true
    }
  }

  const expoOut = [0.16, 1, 0.3, 1] as [number, number, number, number]
  const quartOut = [0.25, 1, 0.5, 1] as [number, number, number, number]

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
  const rightPanelProps = {
    currentStep,
    reactiveMessage,
    isLoadingMessage,
    isGenerating: isLoading,
    isRefining,
    post: isRefining ? refinement : activePost,
    postBeforeRefinement,
    strikethroughWords,
    hasGenerated,
    hasPostSample,
    hasPostLength,
    isFinishing,
    isSaved,
    countdown,
    onContinue: handleContinue,
  }

  return (
    <div className="min-h-screen bg-[#e8e8e8] dark:bg-[#0a0a0b] flex items-center justify-center p-6 lg:p-10">
      <AnimatePresence mode="wait">
        {isFinishing ? (
          <motion.div
            key="finishing"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: expoOut }}
            className="w-full max-w-2xl bg-zinc-950 rounded-[28px] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.14),0_8px_24px_rgba(0,0,0,0.08)] min-h-145"
          >
            <RightPanelPostPreview {...rightPanelProps} />
          </motion.div>
        ) : (
          <motion.div
            key="card"
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.35, ease: expoOut }}
            className="w-full max-w-240 rounded-[28px] overflow-hidden flex min-h-145 shadow-[0_24px_80px_rgba(0,0,0,0.14),0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.5)] dark:ring-1 dark:ring-white/10"
          >
            {/* Left panel — white */}
            <div className="flex-1 min-w-0 bg-white dark:bg-zinc-900 flex flex-col px-10 py-10 lg:px-12 lg:py-12">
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
                        onChange={(v) => updateAnswers('step4', v as VoiceAnswers['step4'])}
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
                    className="text-sm text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors"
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
                    className="px-7 py-2.5 bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 text-sm font-medium rounded-full hover:bg-zinc-800 transition-colors disabled:cursor-not-allowed"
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
            <div className="hidden lg:flex flex-col w-110 shrink-0 bg-zinc-950 relative overflow-hidden">
              <div className="absolute inset-0 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden">
                <RightPanelPostPreview {...rightPanelProps} />
              </div>
              <div className="absolute bottom-0 inset-x-0 h-24 bg-linear-to-t from-zinc-950 to-transparent pointer-events-none z-10" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
