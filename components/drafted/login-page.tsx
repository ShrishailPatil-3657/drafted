"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { createClient } from "@/lib/supabase/client"
import { sendOtp, verifyOtp } from "@/actions/auth"

const EXPO = [0.16, 1, 0.3, 1] as const

type Step = "email" | "otp" | "loading"

// ─── Google icon ──────────────────────────────────────────────────────────────
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z"
        fill="#EA4335"
      />
    </svg>
  )
}

// ─── Shimmer CTA button ───────────────────────────────────────────────────────
function ShimmerButton({
  onClick,
  disabled,
  loading,
  children,
}: {
  onClick?: () => void
  disabled?: boolean
  loading?: boolean
  children: React.ReactNode
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileTap={!disabled && !loading ? { scale: 0.97 } : {}}
      transition={{ duration: 0.1 }}
      className="relative w-full overflow-hidden rounded-full py-3 text-sm font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
    >
      <motion.div
        initial={{ x: "-100%", skewX: -12 }}
        animate={hovered && !disabled && !loading ? { x: "200%" } : { x: "-100%" }}
        transition={{ duration: 0.55, ease: EXPO }}
        className="pointer-events-none absolute inset-y-0 w-1/3"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 50%, transparent 100%)",
        }}
      />
      {loading ? (
        <span className="flex items-center justify-center gap-2.5">
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
            className="inline-block h-3.5 w-3.5 rounded-full border-2"
            style={{
              borderColor: "rgba(255,255,255,0.2)",
              borderTopColor: "white",
            }}
          />
          {children}
        </span>
      ) : (
        children
      )}
    </motion.button>
  )
}

// ─── OTP 6-digit input ────────────────────────────────────────────────────────
function OtpInput({
  onComplete,
  disabled,
}: {
  onComplete: (code: string) => Promise<void>
  disabled: boolean
}) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""))
  const inputRefs = useRef<(HTMLInputElement | null)[]>([
    null, null, null, null, null, null,
  ])

  const commit = (newDigits: string[]) => {
    setDigits(newDigits)
    const code = newDigits.join("")
    if (code.length === 6 && !newDigits.includes("")) {
      onComplete(code)
    }
  }

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1)
    const next = [...digits]
    next[index] = digit
    if (digit && index < 5) inputRefs.current[index + 1]?.focus()
    commit(next)
  }

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && digits[index] === "" && index > 0) {
      const next = [...digits]
      next[index - 1] = ""
      inputRefs.current[index - 1]?.focus()
      commit(next)
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const raw = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6)
    if (!raw) return
    const next = Array(6).fill("") as string[]
    for (let i = 0; i < raw.length; i++) next[i] = raw.charAt(i)
    setDigits(next)
    inputRefs.current[Math.min(raw.length, 5)]?.focus()
    if (raw.length >= 6) onComplete(raw.slice(0, 6))
  }

  const renderBoxes = (indices: number[]) =>
    indices.map((i) => (
      <input
        key={i}
        ref={(el) => {
          inputRefs.current[i] = el
        }}
        type="text"
        inputMode="numeric"
        maxLength={1}
        value={digits[i]}
        onChange={(e) => handleChange(i, e.target.value)}
        onKeyDown={(e) => handleKeyDown(i, e)}
        onPaste={handlePaste}
        disabled={disabled}
        className={[
          "h-14 w-12 rounded-xl text-center text-xl font-mono outline-none border-[1.5px] transition-all duration-150 disabled:opacity-40 text-zinc-900 dark:text-zinc-50",
          digits[i]
            ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-800"
            : "border-zinc-200 bg-white focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-500",
        ].join(" ")}
      />
    ))

  return (
    <div className="flex items-center justify-center gap-2">
      {renderBoxes([0, 1, 2])}
      <div className="mx-1 h-px w-4 bg-zinc-200 dark:bg-zinc-700" />
      {renderBoxes([3, 4, 5])}
    </div>
  )
}

// ─── Step animation variants ──────────────────────────────────────────────────
const stepVariants = {
  enter: { opacity: 0, y: 10, filter: "blur(4px)" },
  center: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -10, filter: "blur(4px)" },
}
const stepTransition = { duration: 0.28, ease: EXPO }

// ─── Right panel — brand content ──────────────────────────────────────────────
function BrandPanel() {
  return (
    <div className="relative flex h-full flex-col px-10 py-12 justify-between overflow-hidden">
      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse at 25% 55%, oklch(0.38 0.09 240 / 0.13) 0%, transparent 65%)",
        }}
      />

      {/* Center content */}
      <div className="relative space-y-8">
        <div className="space-y-3">
          <p
            className="text-xs uppercase tracking-widest"
            style={{ color: "oklch(0.42 0.01 240)" }}
          >
            What you get
          </p>
          <h2
            className="font-display text-[1.55rem] font-semibold leading-[1.2] tracking-tight"
            style={{ color: "oklch(0.97 0.004 240)" }}
          >
            Your voice on LinkedIn.
            <br />
            Consistent.
          </h2>
        </div>

        <div className="space-y-3.5">
          {[
            "Posts that sound exactly like you",
            "Built for B2B founders",
            "Ready in under 8 minutes",
          ].map((point) => (
            <div key={point} className="flex items-start gap-3">
              <div
                className="mt-1.5 h-1 w-1 rounded-full shrink-0"
                style={{ background: "oklch(0.52 0.02 240)" }}
              />
              <p
                className="text-sm leading-relaxed"
                style={{ color: "oklch(0.52 0.01 240)" }}
              >
                {point}
              </p>
            </div>
          ))}
        </div>

        {/* Sample post card */}
        <div
          className="rounded-2xl p-5 space-y-3"
          style={{
            background: "oklch(0.11 0.005 240)",
            border: "1px solid oklch(1 0 0 / 8%)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
              style={{
                background: "oklch(0.25 0.01 240)",
                color: "oklch(0.75 0.01 240)",
              }}
            >
              SP
            </div>
            <div>
              <p
                className="text-xs font-medium leading-none"
                style={{ color: "oklch(0.82 0.006 240)" }}
              >
                Shrishail Patil
              </p>
              <p
                className="text-[11px] mt-0.5"
                style={{ color: "oklch(0.45 0.008 240)" }}
              >
                Founder at Drafted OS
              </p>
            </div>
          </div>
          <div className="space-y-1.5">
            {[
              "Most founders disappear from LinkedIn",
              "for 3 months, post twice, then vanish again.",
              "",
              "Here&rsquo;s how I fixed that in 8 minutes.",
            ].map((line, i) => (
              <p
                key={i}
                className="text-xs leading-relaxed"
                style={{ color: "oklch(0.58 0.008 240)" }}
                dangerouslySetInnerHTML={{ __html: line || "&nbsp;" }}
              />
            ))}
          </div>
          <div
            className="flex items-center gap-4 pt-1 text-[11px]"
            style={{ color: "oklch(0.38 0.008 240)" }}
          >
            <span>👍 128</span>
            <span>24 comments</span>
          </div>
        </div>
      </div>

      {/* Bottom */}
      <p
        className="relative text-xs"
        style={{ color: "oklch(0.32 0.006 240)" }}
      >
        Drafted OS
      </p>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────
export function LoginPage() {
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)
  const searchParams = useSearchParams()
  const betaToken = searchParams.get("beta") ?? undefined

  useEffect(() => {
    if (resendCooldown === 0) return
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  const handleSendOtp = async () => {
    if (!email.trim() || isSending) return
    setIsSending(true)
    setError(null)
    const result = await sendOtp(email.trim())
    setIsSending(false)
    if (result?.error) {
      setError(result.error)
    } else {
      setStep("otp")
      setResendCooldown(30)
    }
  }

  const handleVerify = async (code: string) => {
    setIsVerifying(true)
    setStep("loading")
    setError(null)
    const result = await verifyOtp(email.trim(), code, betaToken)
    if (result?.error) {
      setError(result.error)
      setIsVerifying(false)
      setStep("otp")
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0) return
    setError(null)
    const result = await sendOtp(email.trim())
    if (!result?.error) setResendCooldown(30)
  }

  const handleGoogleSignIn = async () => {
    if (betaToken) {
      document.cookie = `beta_token=${betaToken}; path=/; max-age=600; SameSite=Lax`
    }
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    })
  }

  return (
    <div className="min-h-screen bg-[#e8e8e8] dark:bg-[#0a0a0b] flex items-center justify-center p-6 lg:p-10">
      <motion.div
        initial={{ opacity: 0, y: 28, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.7, ease: EXPO }}
        className="w-full max-w-220 rounded-[28px] overflow-hidden flex min-h-140 shadow-[0_24px_80px_rgba(0,0,0,0.12),0_8px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.5)] dark:ring-1 dark:ring-white/10"
      >
        {/* Left panel — form */}
        <div className="flex-1 bg-white dark:bg-zinc-900 flex flex-col px-10 py-10 lg:px-14 lg:py-12">
          <div className="mb-10">
            <Image
              src="/drafted-icon-text-light.png"
              alt="Drafted OS"
              width={130}
              height={39}
              className="object-contain dark:hidden"
              style={{ height: "auto" }}
            />
            <Image
              src="/drafted-icon-text-dark.png"
              alt="Drafted OS"
              width={130}
              height={39}
              className="hidden object-contain dark:block"
              style={{ height: "auto" }}
            />
          </div>
          <div className="flex-1 flex flex-col justify-center">
            <div className="max-w-85">
              <AnimatePresence mode="wait">

                {/* ── Email step ──────────────────────────────────── */}
                {step === "email" && (
                  <motion.div
                    key="email"
                    variants={stepVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={stepTransition}
                  >
                    <div className="mb-8">
                      <p className="text-xs text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.08em] mb-1.5">
                        Get started
                      </p>
                      <h1 className="font-display text-[1.75rem] font-semibold text-zinc-900 dark:text-zinc-50 tracking-tight leading-[1.2]">
                        Welcome to Drafted OS.
                      </h1>
                      <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed mt-2">
                        Sign in or create your account.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="email-input"
                          className="block text-xs font-medium uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500"
                        >
                          Email
                        </label>
                        <input
                          id="email-input"
                          type="email"
                          placeholder="you@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSendOtp()}
                          className="w-full px-4 py-3 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 transition-colors"
                        />
                      </div>

                      <AnimatePresence>
                        {error && (
                          <motion.p
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EXPO }}
                            className="text-xs text-red-500"
                          >
                            {error}
                          </motion.p>
                        )}
                      </AnimatePresence>

                      <ShimmerButton
                        onClick={handleSendOtp}
                        disabled={!email.trim()}
                        loading={isSending}
                      >
                        {isSending ? "Sending…" : "Continue"}
                      </ShimmerButton>

                      <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-zinc-100 dark:bg-zinc-800" />
                        <span className="text-xs text-zinc-400 dark:text-zinc-500">or</span>
                        <div className="h-px flex-1 bg-zinc-100 dark:bg-zinc-800" />
                      </div>

                      <motion.button
                        type="button"
                        onClick={handleGoogleSignIn}
                        whileTap={{ scale: 0.985 }}
                        transition={{ duration: 0.1 }}
                        className="flex w-full items-center justify-center gap-3 rounded-xl py-3 text-sm font-medium text-zinc-700 bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 hover:border-zinc-300 dark:text-zinc-200 dark:bg-zinc-800/60 dark:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:border-zinc-600 transition-colors"
                      >
                        <GoogleIcon />
                        Continue with Google
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ── OTP step ─────────────────────────────────────── */}
                {step === "otp" && (
                  <motion.div
                    key="otp"
                    variants={stepVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={stepTransition}
                  >
                    <motion.button
                      type="button"
                      onClick={() => {
                        setStep("email")
                        setError(null)
                      }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ duration: 0.1 }}
                      className="mb-7 text-sm text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors"
                    >
                      ← Back
                    </motion.button>

                    <div className="mb-8">
                      <h2 className="font-display text-[1.75rem] font-semibold text-zinc-900 dark:text-zinc-50 tracking-tight leading-[1.2]">
                        Check your inbox.
                      </h2>
                      <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed mt-2">
                        We sent a 6-digit code to{" "}
                        <span className="text-zinc-700 dark:text-zinc-200 font-medium">{email}</span>
                      </p>
                    </div>

                    <div className="space-y-5">
                      <OtpInput onComplete={handleVerify} disabled={isVerifying} />

                      <AnimatePresence>
                        {error && (
                          <motion.p
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EXPO }}
                            className="text-center text-xs text-red-500"
                          >
                            {error}
                          </motion.p>
                        )}
                      </AnimatePresence>

                      <p className="text-center text-xs text-zinc-400 dark:text-zinc-500">
                        Didn&apos;t get it?{" "}
                        <button
                          type="button"
                          onClick={handleResend}
                          disabled={resendCooldown > 0}
                          className={[
                            "transition-colors duration-150 disabled:cursor-default",
                            resendCooldown > 0
                              ? "text-zinc-300 dark:text-zinc-600"
                              : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
                          ].join(" ")}
                        >
                          {resendCooldown > 0
                            ? `Resend in ${resendCooldown}s`
                            : "Resend code"}
                        </button>
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* ── Loading step ─────────────────────────────────── */}
                {step === "loading" && (
                  <motion.div
                    key="loading"
                    variants={stepVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={stepTransition}
                    className="flex min-h-75 flex-col items-center justify-center gap-4"
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                      className="h-7 w-7 rounded-full border-2 border-zinc-200 border-t-zinc-900 dark:border-zinc-700 dark:border-t-zinc-100"
                    />
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Signing you in…</p>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right panel — brand */}
        <div className="hidden lg:block w-90 shrink-0 bg-zinc-950">
          <BrandPanel />
        </div>
      </motion.div>
    </div>
  )
}
