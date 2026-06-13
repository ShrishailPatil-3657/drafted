"use client"

import { useState } from "react"
import { BetaBanner } from "@/components/drafted/beta/beta-banner"
import { BetaFeedbackWidget } from "@/components/drafted/beta/beta-feedback-widget"
import { BetaQuickFeedback } from "@/components/drafted/beta/beta-quick-feedback"

export function BetaUI({ daysRemaining }: { daysRemaining: number }) {
  // Two surfaces: the everyday quick reporter (bug/feature/feedback, repeatable)
  // and the heavier structured survey.
  const [quickOpen, setQuickOpen] = useState(false)
  const [surveyOpen, setSurveyOpen] = useState(false)

  return (
    <>
      <BetaBanner
        daysRemaining={daysRemaining}
        onFeedbackClick={() => setSurveyOpen(true)}
      />
      <BetaQuickFeedback
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onOpenSurvey={() => setSurveyOpen(true)}
      />
      <BetaFeedbackWidget open={surveyOpen} onClose={() => setSurveyOpen(false)} />

      {!quickOpen && !surveyOpen && (
        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          className="fixed bottom-6 right-6 z-30 px-4 py-2.5 text-xs font-medium rounded-full shadow-lg transition-all hover:scale-105 active:scale-95 hidden md:flex items-center gap-2"
          style={{
            background: "oklch(0.12 0.005 240)",
            border: "1px solid oklch(1 0 0 / 12%)",
            color: "oklch(0.65 0.008 240)",
          }}
        >
          <span style={{ color: "oklch(0.82 0.006 240)" }}>●</span>
          Feedback
        </button>
      )}
    </>
  )
}
