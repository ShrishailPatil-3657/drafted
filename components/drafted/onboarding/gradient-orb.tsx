'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const PALETTE_COUNT = 5
const STORAGE_KEY = 'drafted_orb_palette'

export function GradientOrb() {
  const [palette, setPalette] = useState<number | null>(null)

  // Palette is read from localStorage (or randomized) on mount and deferred to
  // the client to avoid an SSR hydration mismatch. Setting state on mount is the
  // intended pattern here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored !== null) {
      const idx = parseInt(stored, 10)
      setPalette(Number.isFinite(idx) && idx >= 0 && idx < PALETTE_COUNT ? idx : 0)
    } else {
      const idx = Math.floor(Math.random() * PALETTE_COUNT)
      localStorage.setItem(STORAGE_KEY, String(idx))
      setPalette(idx)
    }
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  if (palette === null) return null

  return (
    <motion.div
      animate={{ scale: [1, 1.04, 1] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      style={{ flexShrink: 0 }}
    >
      <div className={`drafted-orb drafted-orb-p${palette}`}>
        {[0, 1, 2, 3, 4].map((b) => (
          <div key={b} className={`drafted-blob drafted-blob-p${palette}-b${b}`} />
        ))}
      </div>
    </motion.div>
  )
}
