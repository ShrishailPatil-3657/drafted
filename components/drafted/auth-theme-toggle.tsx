"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import { motion } from "framer-motion"

// Discreet floating theme toggle for the unauthenticated surfaces (login +
// onboarding). The dashboard has its own toggle in the header — this gives the
// same control before a session exists.
export function AuthThemeToggle() {
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()

  // next-themes mounted guard — render a placeholder until hydration so we
  // never flash the wrong icon. Setting state on mount is intended here.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  const isDark = resolvedTheme === "dark"

  return (
    <motion.button
      type="button"
      aria-label="Toggle theme"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      whileTap={{ scale: 0.92 }}
      transition={{ duration: 0.12 }}
      className="fixed top-5 right-5 z-50 flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/70 text-zinc-600 backdrop-blur-md transition-colors hover:bg-white hover:text-zinc-900 dark:border-white/10 dark:bg-white/5 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
    >
      {mounted ? (
        isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
      ) : (
        <span className="h-4 w-4" />
      )}
    </motion.button>
  )
}
