'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

type PillSelectorProps = {
  options: string[]
  selected: string[]
  multiSelect?: boolean
  onChange: (selected: string[]) => void
  showOtherInput?: boolean
  otherValue?: string
  onOtherChange?: (value: string) => void
  otherPlaceholder?: string
}

export function PillSelector({
  options,
  selected,
  multiSelect = true,
  onChange,
  showOtherInput = true,
  otherValue = '',
  onOtherChange,
  otherPlaceholder = 'Describe yours...',
}: PillSelectorProps) {
  const [otherExpanded, setOtherExpanded] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (otherExpanded && inputRef.current) {
      inputRef.current.focus()
    }
  }, [otherExpanded])

  function toggle(option: string) {
    if (multiSelect) {
      onChange(
        selected.includes(option)
          ? selected.filter((s) => s !== option)
          : [...selected, option]
      )
    } else {
      onChange(selected.includes(option) ? [] : [option])
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => toggle(option)}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium border transition-all duration-150',
              selected.includes(option)
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
            )}
          >
            {option}
          </button>
        ))}
        {showOtherInput && (
          <button
            type="button"
            onClick={() => setOtherExpanded((v) => !v)}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium border transition-all duration-150 flex items-center gap-1',
              otherExpanded
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
            )}
          >
            Other
            <motion.span
              animate={{ rotate: otherExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="inline-block text-xs"
            >
              ↓
            </motion.span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {otherExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <input
              ref={inputRef}
              type="text"
              value={otherValue}
              onChange={(e) => onOtherChange?.(e.target.value)}
              placeholder={otherPlaceholder}
              className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
