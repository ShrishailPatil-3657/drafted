"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bug, Lightbulb, MessageSquare } from "lucide-react"
import { submitBetaReport, type BetaReportType } from "@/actions/beta"

const EXPO = [0.16, 1, 0.3, 1] as const

const TYPES: { key: BetaReportType; label: string; icon: typeof Bug; placeholder: string }[] = [
  { key: "bug", label: "Bug", icon: Bug, placeholder: "What broke? What were you doing when it happened?" },
  { key: "feature", label: "Feature", icon: Lightbulb, placeholder: "What would you love Drafted to do?" },
  { key: "feedback", label: "Feedback", icon: MessageSquare, placeholder: "Anything on your mind — good or bad." },
]

export function BetaQuickFeedback({
  open,
  onClose,
  onOpenSurvey,
}: {
  open: boolean
  onClose: () => void
  onOpenSurvey: () => void
}) {
  const [type, setType] = useState<BetaReportType>("bug")
  const [message, setMessage] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState("")

  function reset() {
    setMessage("")
    setStatus("idle")
    setErrorMsg("")
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!message.trim()) {
      setErrorMsg("Add a message first.")
      return
    }
    setStatus("loading")
    setErrorMsg("")
    const result = await submitBetaReport({ type, message })
    if (result.error) {
      setErrorMsg(result.error)
      setStatus("error")
    } else {
      setStatus("success")
    }
  }

  const activePlaceholder = TYPES.find((t) => t.key === type)?.placeholder ?? ""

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
                <p className="text-sm font-semibold" style={{ color: "oklch(0.92 0.005 240)" }}>
                  Report a bug or share an idea
                </p>
                <p className="text-xs mt-0.5" style={{ color: "oklch(0.45 0.008 240)" }}>
                  Send as many as you like — we read every one.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-lg transition-colors"
                style={{ color: "oklch(0.4 0.006 240)" }}
                aria-label="Close panel"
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
                  <p className="text-sm font-medium" style={{ color: "oklch(0.82 0.006 240)" }}>
                    Got it. Thank you.
                  </p>
                  <p className="text-xs" style={{ color: "oklch(0.45 0.008 240)" }}>
                    Found something else? Send another.
                  </p>
                  <button
                    type="button"
                    onClick={reset}
                    className="mt-2 w-full py-3 text-sm font-medium rounded-full transition-colors"
                    style={{ background: "oklch(0.92 0.005 240)", color: "oklch(0.1 0.005 240)" }}
                  >
                    Send another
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
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Type selector */}
                  <div
                    className="grid grid-cols-3 gap-1 p-1 rounded-xl"
                    style={{ background: "oklch(0.12 0.005 240)", border: "1px solid oklch(1 0 0 / 8%)" }}
                  >
                    {TYPES.map((t) => {
                      const Icon = t.icon
                      const active = type === t.key
                      return (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setType(t.key)}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors"
                          style={
                            active
                              ? { background: "oklch(0.2 0.005 240)", color: "oklch(0.92 0.005 240)" }
                              : { color: "oklch(0.5 0.008 240)" }
                          }
                        >
                          <Icon className="size-3.5" />
                          {t.label}
                        </button>
                      )
                    })}
                  </div>

                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    maxLength={2000}
                    rows={6}
                    placeholder={activePlaceholder}
                    className="w-full px-4 py-3 text-sm rounded-xl resize-none focus:outline-none transition-colors placeholder:opacity-40"
                    style={{
                      background: "oklch(0.13 0.005 240)",
                      border: "1px solid oklch(1 0 0 / 10%)",
                      color: "oklch(0.88 0.005 240)",
                    }}
                  />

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
                    style={{ background: "oklch(0.92 0.005 240)", color: "oklch(0.1 0.005 240)" }}
                  >
                    {status === "loading" ? "Sending…" : "Send"}
                  </button>

                  <p className="text-center text-xs" style={{ color: "oklch(0.4 0.006 240)" }}>
                    Got more to say?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onOpenSurvey()
                      }}
                      className="underline transition-colors hover:text-zinc-300"
                      style={{ color: "oklch(0.6 0.008 240)" }}
                    >
                      Take the full survey →
                    </button>
                  </p>
                </form>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
