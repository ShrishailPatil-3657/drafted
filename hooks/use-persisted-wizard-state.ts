'use client'

import { useState, useEffect, useCallback } from 'react'
import type { VoiceAnswers } from '@/types/voice'

const STORAGE_KEY = 'drafted_onboarding_v1'

type PersistedState = {
  currentStep: number
  answers: VoiceAnswers
}

function readStorage(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as PersistedState
  } catch {
    return null
  }
}

function writeStorage(state: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // quota exceeded or storage unavailable — fail silently
  }
}

export function clearWizardStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // fail silently
  }
}

export function usePersistedWizardState(initialName: string) {
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<VoiceAnswers>({})
  const [hydrated, setHydrated] = useState(false)

  // Restore from localStorage after mount (deliberately deferred to avoid an SSR
  // hydration mismatch — the wizard renders defaults on the server, then rehydrates
  // here). Setting state on mount is intended.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const saved = readStorage()
    if (saved) {
      setCurrentStep(saved.currentStep)
      // Pre-fill name from auth if step0 exists but name was empty
      if (saved.answers.step0 && !saved.answers.step0.name && initialName) {
        setAnswers({
          ...saved.answers,
          step0: { ...saved.answers.step0, name: initialName },
        })
      } else {
        setAnswers(saved.answers)
      }
    }
    setHydrated(true)
  }, [initialName])
  /* eslint-enable react-hooks/set-state-in-effect */

  // Persist on every change after hydration
  useEffect(() => {
    if (!hydrated) return
    writeStorage({ currentStep, answers })
  }, [currentStep, answers, hydrated])

  const clearStorage = useCallback(() => {
    clearWizardStorage()
  }, [])

  return { currentStep, setCurrentStep, answers, setAnswers, hydrated, clearStorage }
}
