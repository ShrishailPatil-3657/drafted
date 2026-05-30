'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const PALETTE_COUNT = 5
const STORAGE_KEY = 'drafted_orb_palette'

export function GradientOrb() {
  const [palette, setPalette] = useState<number | null>(null)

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
