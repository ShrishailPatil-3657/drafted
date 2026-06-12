"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { applyForBeta } from "@/actions/beta"

const EXPO = [0.16, 1, 0.3, 1] as const

export function BetaApplyForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState("")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus("loading")
    setErrorMsg("")
    const formData = new FormData(e.currentTarget)
    const result = await applyForBeta(formData)
    if (result.error) {
      setErrorMsg(result.error)
      setStatus("error")
    } else {
      setStatus("success")
    }
  }

  if (status === "success") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EXPO }}
        className="text-center space-y-3"
      >
        <div className="text-2xl">✓</div>
        <h2 className="text-lg font-semibold text-zinc-900">Application received.</h2>
        <p className="text-sm text-zinc-500">
          We'll review it and send you access within 24 hours.
        </p>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label className="block text-xs font-medium uppercase tracking-[0.08em] text-zinc-400">
          Name
        </label>
        <input
          name="name"
          type="text"
          required
          placeholder="Your full name"
          className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-xs font-medium uppercase tracking-[0.08em] text-zinc-400">
          Work email
        </label>
        <input
          name="email"
          type="email"
          required
          placeholder="you@company.com"
          className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-xs font-medium uppercase tracking-[0.08em] text-zinc-400">
          Why are you a good fit?{" "}
          <span className="normal-case text-zinc-300">(optional)</span>
        </label>
        <textarea
          name="reason"
          maxLength={300}
          rows={3}
          placeholder="What are you building, and why does LinkedIn matter for it?"
          className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors resize-none"
        />
      </div>

      <AnimatePresence>
        {status === "error" && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-xs text-red-500"
          >
            {errorMsg}
          </motion.p>
        )}
      </AnimatePresence>

      <motion.button
        type="submit"
        disabled={status === "loading"}
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.1 }}
        className="w-full py-3 text-sm font-medium bg-zinc-900 text-white rounded-full hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {status === "loading" ? "Sending…" : "Request beta access"}
      </motion.button>
    </form>
  )
}
