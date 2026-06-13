"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { submitBetaFeedback } from "@/actions/beta"

const EXPO = [0.16, 1, 0.3, 1] as const

function StarRating({
  value,
  onChange,
}: {
  value: number
  onChange: (v: number) => void
}) {
  const [hovered, setHovered] = useState(0)
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
          className="text-2xl transition-all duration-75 focus:outline-none"
          style={{ color: star <= (hovered || value) ? "#f59e0b" : "oklch(0.25 0.005 240)" }}
          aria-label={`${star} star`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

function PaySlider({
  value,
  onChange,
}: {
  value: number
  onChange: (v: number) => void
}) {
  const label =
    value <= 2
      ? "Not at all"
      : value <= 4
      ? "Probably not"
      : value <= 6
      ? "Maybe"
      : value <= 8
      ? "Very likely"
      : "Absolutely"

  return (
    <div className="space-y-2">
      <input
        type="range"
        min={1}
        max={10}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-zinc-900"
      />
      <div
        className="flex justify-between text-xs"
        style={{ color: "oklch(0.45 0.008 240)" }}
      >
        <span>Not at all</span>
        <span
          className="font-medium"
          style={{ color: "oklch(0.75 0.008 240)" }}
        >
          {value}/10 — {label}
        </span>
        <span>Absolutely</span>
      </div>
    </div>
  )
}

export function BetaFeedbackWidget({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [rating, setRating] = useState(0)
  const [payLikelihood, setPayLikelihood] = useState(5)
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState("")

  function reset() {
    setRating(0)
    setPayLikelihood(5)
    setStatus("idle")
    setErrorMsg("")
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!rating) {
      setErrorMsg("Please give a star rating.")
      return
    }
    setStatus("loading")
    setErrorMsg("")
    const formData = new FormData(e.currentTarget)
    formData.set("rating", String(rating))
    formData.set("pay_likelihood", String(payLikelihood))
    const result = await submitBetaFeedback(formData)
    if (result.error) {
      setErrorMsg(result.error)
      setStatus("error")
    } else {
      setStatus("success")
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40"
            style={{ background: "oklch(0 0 0 / 40%)" }}
          />

          <motion.div
            key="panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: EXPO }}
            className="fixed right-0 top-0 bottom-0 z-50 flex flex-col w-full max-w-md shadow-2xl"
            style={{
              background: "oklch(0.09 0.005 240)",
              borderLeft: "1px solid oklch(1 0 0 / 8%)",
            }}
          >
            <div
              className="flex items-center justify-between px-6 py-5 shrink-0"
              style={{ borderBottom: "1px solid oklch(1 0 0 / 8%)" }}
            >
              <div>
                <p
                  className="text-sm font-semibold"
                  style={{ color: "oklch(0.92 0.005 240)" }}
                >
                  Share your feedback
                </p>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "oklch(0.45 0.008 240)" }}
                >
                  We read every submission.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-lg transition-colors"
                style={{ color: "oklch(0.4 0.006 240)" }}
                aria-label="Close feedback panel"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {status === "success" ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center justify-center h-full text-center gap-4"
                >
                  <div className="text-4xl">✓</div>
                  <p
                    className="text-sm font-medium"
                    style={{ color: "oklch(0.82 0.006 240)" }}
                  >
                    Your feedback is in.
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: "oklch(0.45 0.008 240)" }}
                  >
                    We read every single one.
                  </p>
                  <button
                    type="button"
                    onClick={reset}
                    className="mt-2 w-full py-3 text-sm font-medium rounded-full transition-colors"
                    style={{ background: "oklch(0.92 0.005 240)", color: "oklch(0.1 0.005 240)" }}
                  >
                    Submit more feedback
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs underline transition-colors"
                    style={{ color: "oklch(0.5 0.008 240)" }}
                  >
                    Close
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-7">
                  <div className="space-y-3">
                    <label
                      className="block text-xs font-medium uppercase tracking-[0.08em]"
                      style={{ color: "oklch(0.45 0.008 240)" }}
                    >
                      Overall experience
                    </label>
                    <StarRating value={rating} onChange={setRating} />
                  </div>

                  <div className="space-y-2">
                    <label
                      className="block text-xs font-medium uppercase tracking-[0.08em]"
                      style={{ color: "oklch(0.45 0.008 240)" }}
                    >
                      Most valuable thing Drafted did for you
                    </label>
                    <textarea
                      name="most_valuable"
                      required
                      maxLength={500}
                      rows={3}
                      placeholder="What actually helped…"
                      className="w-full px-4 py-3 text-sm rounded-xl resize-none focus:outline-none transition-colors placeholder:opacity-40"
                      style={{
                        background: "oklch(0.13 0.005 240)",
                        border: "1px solid oklch(1 0 0 / 10%)",
                        color: "oklch(0.88 0.005 240)",
                      }}
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      className="block text-xs font-medium uppercase tracking-[0.08em]"
                      style={{ color: "oklch(0.45 0.008 240)" }}
                    >
                      What was confusing or frustrating?{" "}
                      <span className="normal-case opacity-50">(optional)</span>
                    </label>
                    <textarea
                      name="frustrating"
                      maxLength={500}
                      rows={3}
                      placeholder="Be blunt…"
                      className="w-full px-4 py-3 text-sm rounded-xl resize-none focus:outline-none transition-colors placeholder:opacity-40"
                      style={{
                        background: "oklch(0.13 0.005 240)",
                        border: "1px solid oklch(1 0 0 / 10%)",
                        color: "oklch(0.88 0.005 240)",
                      }}
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      className="block text-xs font-medium uppercase tracking-[0.08em]"
                      style={{ color: "oklch(0.45 0.008 240)" }}
                    >
                      The one thing you'd add{" "}
                      <span className="normal-case opacity-50">(optional)</span>
                    </label>
                    <textarea
                      name="missing_feature"
                      maxLength={500}
                      rows={2}
                      placeholder="If you could change one thing…"
                      className="w-full px-4 py-3 text-sm rounded-xl resize-none focus:outline-none transition-colors placeholder:opacity-40"
                      style={{
                        background: "oklch(0.13 0.005 240)",
                        border: "1px solid oklch(1 0 0 / 10%)",
                        color: "oklch(0.88 0.005 240)",
                      }}
                    />
                  </div>

                  <div className="space-y-3">
                    <label
                      className="block text-xs font-medium uppercase tracking-[0.08em]"
                      style={{ color: "oklch(0.45 0.008 240)" }}
                    >
                      How likely are you to pay for this?
                    </label>
                    <PaySlider value={payLikelihood} onChange={setPayLikelihood} />
                  </div>

                  <AnimatePresence>
                    {errorMsg && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-xs text-red-400"
                      >
                        {errorMsg}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="w-full py-3 text-sm font-medium rounded-full disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    style={{
                      background: "oklch(0.92 0.005 240)",
                      color: "oklch(0.1 0.005 240)",
                    }}
                  >
                    {status === "loading" ? "Submitting…" : "Submit feedback"}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
