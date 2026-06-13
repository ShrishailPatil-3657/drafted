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

const EASE_OUT_QUART = [0.25, 1, 0.5, 1] as [number, number, number, number]
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as [number, number, number, number]

const pillVariants = {
  hidden: { opacity: 0, scale: 0.88 },
  visible: { opacity: 1, scale: 1 },
}

const fillTransition = { duration: 0.2, ease: EASE_OUT_EXPO }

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
  const [localOtherValue, setLocalOtherValue] = useState(otherValue)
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
      <motion.div
        className="flex flex-wrap gap-2"
        initial="hidden"
        animate="visible"
        variants={{
          visible: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } },
        }}
      >
        {options.map((option) => {
          const isActive = selected.includes(option)
          return (
            <motion.button
              key={option}
              type="button"
              variants={pillVariants}
              transition={{ duration: 0.22, ease: EASE_OUT_QUART }}
              whileTap={{ scale: 0.9, transition: { duration: 0.1 } }}
              onClick={() => toggle(option)}
              className={cn(
                'relative overflow-hidden px-4 py-1.5 rounded-full text-[13px] font-medium border transition-colors duration-200',
                isActive
                  ? 'border-zinc-900 dark:border-zinc-100'
                  : 'border-zinc-200 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500'
              )}
            >
              {/* spring fill */}
              <motion.span
                aria-hidden
                className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-50 pointer-events-none"
                initial={false}
                animate={{
                  clipPath: isActive
                    ? 'inset(0 0% 0 0 round 9999px)'
                    : 'inset(0 100% 0 0 round 9999px)',
                }}
                transition={fillTransition}
              />
              <span className={cn('relative z-10 transition-colors duration-200', isActive ? 'text-white dark:text-zinc-900' : 'text-zinc-700 dark:text-zinc-300')}>
                {option}
              </span>
            </motion.button>
          )
        })}

        {showOtherInput && (
          <motion.button
            type="button"
            variants={pillVariants}
            transition={{ duration: 0.22, ease: EASE_OUT_QUART }}
            whileTap={{ scale: 0.9, transition: { duration: 0.1 } }}
            onClick={() => setOtherExpanded((v) => !v)}
            className={cn(
              'relative overflow-hidden px-4 py-2 rounded-full text-sm font-medium border transition-colors duration-200',
              otherExpanded
                ? 'border-zinc-900 dark:border-zinc-100'
                : 'border-zinc-200 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500'
            )}
          >
            {/* spring fill */}
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-50 pointer-events-none"
              initial={false}
              animate={{
                clipPath: otherExpanded
                  ? 'inset(0 0% 0 0 round 9999px)'
                  : 'inset(0 100% 0 0 round 9999px)',
              }}
              transition={fillTransition}
            />
            <span className={cn('relative z-10 flex items-center gap-1 transition-colors duration-200', otherExpanded ? 'text-white dark:text-zinc-900' : 'text-zinc-700 dark:text-zinc-300')}>
              Other
              <motion.span
                animate={{ rotate: otherExpanded ? 180 : 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT_QUART }}
                className="inline-block text-xs"
              >
                ↓
              </motion.span>
            </span>
          </motion.button>
        )}
      </motion.div>

      <AnimatePresence>
        {otherExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT_QUART }}
            className="overflow-hidden"
          >
            <input
              ref={inputRef}
              type="text"
              value={onOtherChange ? otherValue : localOtherValue}
              onChange={(e) => {
                setLocalOtherValue(e.target.value)
                onOtherChange?.(e.target.value)
              }}
              placeholder={otherPlaceholder}
              className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 transition-colors"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
