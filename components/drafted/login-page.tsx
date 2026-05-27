"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { createClient } from "@/lib/supabase/client"
import { sendOtp, verifyOtp } from "@/actions/auth"

const EXPO = [0.16, 1, 0.3, 1] as const

type Step = "email" | "otp" | "loading"

// ─── Ambient orb ────────────────────────────────────────────────────────────
function AmbientOrb({
  className,
  style,
  delay = 0,
  duration = 18,
}: {
  className: string
  style?: React.CSSProperties
  delay?: number
  duration?: number
}) {
  return (
    <motion.div
      className={className}
      style={style}
      animate={{
        x: [0, 30, -20, 10, 0],
        y: [0, -25, 15, -10, 0],
        scale: [1, 1.08, 0.96, 1.04, 1],
      }}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    />
  )
}

// ─── Shimmer CTA button ──────────────────────────────────────────────────────
function ShimmerButton({
  onClick,
  disabled,
  children,
}: {
  onClick?: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileTap={disabled ? {} : { scale: 0.985 }}
      transition={{ duration: 0.12 }}
      className="relative w-full overflow-hidden rounded-lg py-3 text-sm font-semibold tracking-wide disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        background: "oklch(0.96 0.004 240)",
        color: "oklch(0.1 0.005 240)",
        fontFamily: "var(--font-geist-sans)",
      }}
    >
      <motion.div
        initial={{ x: "-100%", skewX: -12 }}
        animate={hovered && !disabled ? { x: "200%" } : { x: "-100%" }}
        transition={{ duration: 0.55, ease: EXPO }}
        className="pointer-events-none absolute inset-y-0 w-1/3"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, oklch(1 0 0 / 0.35) 50%, transparent 100%)",
        }}
      />
      {children}
    </motion.button>
  )
}

// ─── Google icon ─────────────────────────────────────────────────────────────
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

// ─── OTP 6-digit input ───────────────────────────────────────────────────────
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

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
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
    const next = Array(6).fill("")
    for (let i = 0; i < raw.length; i++) next[i] = raw[i]
    setDigits(next)
    inputRefs.current[Math.min(raw.length, 5)]?.focus()
    if (raw.length >= 6) onComplete(raw.slice(0, 6))
  }

  const boxStyle = (filled: boolean): React.CSSProperties => ({
    background: "oklch(0.11 0.005 240)",
    color: "oklch(0.97 0.004 240)",
    boxShadow: filled
      ? "0 0 0 1.5px oklch(0.65 0.04 240), 0 0 12px oklch(0.55 0.05 240 / 0.12)"
      : "0 0 0 1px oklch(1 0 0 / 11%)",
    transition: "box-shadow 0.18s",
  })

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
        className="h-14 w-12 rounded-lg text-center text-xl font-mono outline-none disabled:opacity-40"
        style={boxStyle(!!digits[i])}
      />
    ))

  return (
    <div className="flex items-center justify-center gap-2">
      {renderBoxes([0, 1, 2])}
      <div className="mx-1 h-px w-4" style={{ background: "oklch(1 0 0 / 20%)" }} />
      {renderBoxes([3, 4, 5])}
    </div>
  )
}

// ─── Step animation variants ─────────────────────────────────────────────────
const stepVariants = {
  enter: { opacity: 0, y: 8, filter: "blur(4px)" },
  center: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -8, filter: "blur(4px)" },
}
const stepTransition = { duration: 0.28, ease: EXPO }

// ─── Main component ──────────────────────────────────────────────────────────
export function LoginPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState("")
  const [emailFocused, setEmailFocused] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)

  // Noise grain canvas — drawn once
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    canvas.width = 256
    canvas.height = 256
    const imageData = ctx.createImageData(256, 256)
    for (let i = 0; i < imageData.data.length; i += 4) {
      const v = Math.random() * 255
      imageData.data[i] = v
      imageData.data[i + 1] = v
      imageData.data[i + 2] = v
      imageData.data[i + 3] = 18
    }
    ctx.putImageData(imageData, 0, 0)
  }, [])

  // Resend countdown ticker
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
    const result = await verifyOtp(email.trim(), code)
    // Only reached if verifyOtp returned an error (redirect throws, never returns)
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
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    })
  }

  return (
    <div
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4"
      style={{ background: "oklch(0.07 0.005 240)" }}
    >
      {/* Grain overlay */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.35]"
        style={{ mixBlendMode: "overlay" }}
      />

      {/* Dot grid */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="white" fillOpacity="0.03" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots)" />
      </svg>

      {/* Ambient orbs */}
      <AmbientOrb
        className="pointer-events-none absolute -left-48 -top-48 h-[42rem] w-[42rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, oklch(0.38 0.09 240 / 0.14) 0%, transparent 70%)",
        }}
        duration={22}
      />
      <AmbientOrb
        className="pointer-events-none absolute -bottom-48 -right-24 h-[36rem] w-[36rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, oklch(0.5 0.07 270 / 0.1) 0%, transparent 70%)",
        }}
        delay={7}
        duration={28}
      />

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 28, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.85, ease: EXPO }}
        className="relative z-10 w-full max-w-[420px] overflow-hidden rounded-2xl"
        style={{
          background: "oklch(0.095 0.005 240)",
          border: "1px solid oklch(1 0 0 / 8%)",
          boxShadow:
            "0 0 80px oklch(0.4 0.06 240 / 0.08), 0 32px 64px oklch(0 0 0 / 0.4)",
        }}
      >
        {/* Logo */}
        <div className="flex justify-center pb-7 pt-10">
          <Image
            src="/drafted-logo.png"
            alt="Drafted"
            width={110}
            height={36}
            className="object-contain"
            style={{ mixBlendMode: "screen" }}
          />
        </div>

        {/* Step content */}
        <div className="min-h-[360px] px-10 pb-10">
          <AnimatePresence mode="wait">
            {/* ── Step 1: Email ───────────────────────────────────────── */}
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
                  <h1
                    className="mb-1.5"
                    style={{
                      fontFamily: "var(--font-bricolage)",
                      fontSize: "1.5rem",
                      fontWeight: 700,
                      letterSpacing: "-0.025em",
                      color: "oklch(0.97 0.004 240)",
                    }}
                  >
                    Welcome to Drafted
                  </h1>
                  <p
                    className="text-sm"
                    style={{
                      color: "oklch(0.45 0.01 240)",
                      fontFamily: "var(--font-geist-sans)",
                    }}
                  >
                    Sign in or create your account.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Email input */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="email-input"
                      className="block text-[10px] font-medium uppercase tracking-[0.18em]"
                      style={{
                        color: "oklch(0.44 0.01 240)",
                        fontFamily: "var(--font-geist-sans)",
                      }}
                    >
                      Email
                    </label>
                    <motion.div
                      animate={{
                        boxShadow: emailFocused
                          ? "0 0 0 1.5px oklch(0.65 0.04 240), 0 0 18px oklch(0.55 0.05 240 / 0.15)"
                          : "0 0 0 1px oklch(1 0 0 / 11%)",
                      }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden rounded-lg"
                    >
                      <input
                        id="email-input"
                        type="email"
                        placeholder="you@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={() => setEmailFocused(true)}
                        onBlur={() => setEmailFocused(false)}
                        onKeyDown={(e) => e.key === "Enter" && handleSendOtp()}
                        className="w-full px-4 py-3 text-sm outline-none"
                        style={{
                          background: "oklch(0.11 0.005 240)",
                          color: "oklch(0.95 0.003 240)",
                          fontFamily: "var(--font-geist-sans)",
                        }}
                      />
                    </motion.div>
                  </div>

                  {error && (
                    <p
                      className="text-xs"
                      style={{
                        color: "oklch(0.65 0.15 20)",
                        fontFamily: "var(--font-geist-sans)",
                      }}
                    >
                      {error}
                    </p>
                  )}

                  <ShimmerButton
                    onClick={handleSendOtp}
                    disabled={isSending || !email.trim()}
                  >
                    {isSending ? "Sending…" : "Continue"}
                  </ShimmerButton>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div
                      className="h-px flex-1"
                      style={{ background: "oklch(1 0 0 / 8%)" }}
                    />
                    <span
                      className="text-xs"
                      style={{
                        color: "oklch(0.38 0.008 240)",
                        fontFamily: "var(--font-geist-sans)",
                      }}
                    >
                      or
                    </span>
                    <div
                      className="h-px flex-1"
                      style={{ background: "oklch(1 0 0 / 8%)" }}
                    />
                  </div>

                  {/* Google */}
                  <motion.button
                    type="button"
                    onClick={handleGoogleSignIn}
                    whileTap={{ scale: 0.985 }}
                    transition={{ duration: 0.12 }}
                    className="flex w-full items-center justify-center gap-3 rounded-lg py-3 text-sm font-medium"
                    style={{
                      background: "oklch(0.11 0.005 240)",
                      color: "oklch(0.82 0.008 240)",
                      border: "1px solid oklch(1 0 0 / 10%)",
                      fontFamily: "var(--font-geist-sans)",
                      transition: "background 0.18s, border-color 0.18s",
                    }}
                    onMouseEnter={(e) => {
                      ;(e.currentTarget as HTMLButtonElement).style.background =
                        "oklch(0.13 0.005 240)"
                      ;(e.currentTarget as HTMLButtonElement).style.borderColor =
                        "oklch(1 0 0 / 16%)"
                    }}
                    onMouseLeave={(e) => {
                      ;(e.currentTarget as HTMLButtonElement).style.background =
                        "oklch(0.11 0.005 240)"
                      ;(e.currentTarget as HTMLButtonElement).style.borderColor =
                        "oklch(1 0 0 / 10%)"
                    }}
                  >
                    <GoogleIcon />
                    Continue with Google
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* ── Step 2: OTP ─────────────────────────────────────────── */}
            {step === "otp" && (
              <motion.div
                key="otp"
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={stepTransition}
              >
                <button
                  type="button"
                  onClick={() => {
                    setStep("email")
                    setError(null)
                  }}
                  className="mb-7 flex items-center gap-1.5 text-xs transition-colors duration-150"
                  style={{
                    color: "oklch(0.42 0.01 240)",
                    fontFamily: "var(--font-geist-sans)",
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.color =
                      "oklch(0.7 0.01 240)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.color =
                      "oklch(0.42 0.01 240)")
                  }
                >
                  ← Back
                </button>

                <div className="mb-8">
                  <h2
                    className="mb-1.5"
                    style={{
                      fontFamily: "var(--font-bricolage)",
                      fontSize: "1.5rem",
                      fontWeight: 700,
                      letterSpacing: "-0.025em",
                      color: "oklch(0.97 0.004 240)",
                    }}
                  >
                    Check your inbox
                  </h2>
                  <p
                    className="text-sm"
                    style={{
                      color: "oklch(0.45 0.01 240)",
                      fontFamily: "var(--font-geist-sans)",
                    }}
                  >
                    We sent a 6-digit code to{" "}
                    <span style={{ color: "oklch(0.72 0.01 240)" }}>{email}</span>
                  </p>
                </div>

                <div className="space-y-5">
                  <OtpInput onComplete={handleVerify} disabled={isVerifying} />

                  {error && (
                    <p
                      className="text-center text-xs"
                      style={{
                        color: "oklch(0.65 0.15 20)",
                        fontFamily: "var(--font-geist-sans)",
                      }}
                    >
                      {error}
                    </p>
                  )}

                  <p
                    className="text-center text-xs"
                    style={{
                      color: "oklch(0.38 0.008 240)",
                      fontFamily: "var(--font-geist-sans)",
                    }}
                  >
                    Didn&apos;t get it?{" "}
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resendCooldown > 0}
                      className="transition-colors duration-150 disabled:cursor-default"
                      style={{
                        color:
                          resendCooldown > 0
                            ? "oklch(0.35 0.008 240)"
                            : "oklch(0.65 0.01 240)",
                        fontFamily: "var(--font-geist-sans)",
                      }}
                      onMouseEnter={(e) => {
                        if (resendCooldown === 0) {
                          (e.currentTarget as HTMLButtonElement).style.color =
                            "oklch(0.82 0.008 240)"
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (resendCooldown === 0) {
                          (e.currentTarget as HTMLButtonElement).style.color =
                            "oklch(0.65 0.01 240)"
                        }
                      }}
                    >
                      {resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : "Resend code"}
                    </button>
                  </p>
                </div>
              </motion.div>
            )}

            {/* ── Step 3: Loading ─────────────────────────────────────── */}
            {step === "loading" && (
              <motion.div
                key="loading"
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={stepTransition}
                className="flex min-h-[300px] flex-col items-center justify-center gap-4"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                  className="h-7 w-7 rounded-full"
                  style={{
                    border: "2px solid oklch(1 0 0 / 10%)",
                    borderTopColor: "oklch(0.75 0.04 240)",
                  }}
                />
                <p
                  className="text-sm"
                  style={{
                    color: "oklch(0.45 0.01 240)",
                    fontFamily: "var(--font-geist-sans)",
                  }}
                >
                  Signing you in…
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <style>{`
        @media (prefers-reduced-motion: reduce) {
          * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
        }
        input::placeholder { color: oklch(0.32 0.006 240); }
      `}</style>
    </div>
  )
}
