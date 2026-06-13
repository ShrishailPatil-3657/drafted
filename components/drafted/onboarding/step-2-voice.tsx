'use client'

import { useCallback } from 'react'
import { motion } from 'framer-motion'
import { PillSelector } from './pill-selector'
import { useAudioRecorder } from '@/hooks/use-audio-recorder'
import type { Step2Answers } from '@/types/voice'

const STYLE_OPTIONS = [
  'Concise and direct',
  'Challenges conventional thinking',
  'Leads with narrative',
  'Anchors points in data',
  'Practical and actionable',
  'Approachable and conversational',
  'Polished and considered',
]

type Props = {
  value: Partial<Step2Answers>
  onChange: (v: Partial<Step2Answers>) => void
}

export function Step2Voice({ value, onChange }: Props) {
  const handleTranscript = useCallback(
    (text: string) => {
      const current = (value.voice_text ?? '').trim()
      const appended = current ? `${current} ${text}` : text
      onChange({ ...value, voice_text: appended })
    },
    [value, onChange]
  )

  const { state, formattedTime, toggle } = useAudioRecorder(handleTranscript)

  const micIcon = (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  )

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.08em] mb-1">Your voice</p>
        <h2 className="font-display text-[1.75rem] font-semibold text-zinc-900 dark:text-zinc-50 tracking-tight leading-[1.2]">
          How do you communicate?
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400 text-base leading-relaxed mt-2">
          Describe how you actually talk — not how you&rsquo;d like to. This is the highest-signal input in your entire profile.
        </p>
      </div>

      {/* Textarea + mic toolbar */}
      <div className="rounded-xl border border-zinc-200 overflow-hidden focus-within:border-zinc-400 dark:border-zinc-700 dark:focus-within:border-zinc-500 transition-colors">
        <textarea
          value={value.voice_text ?? ''}
          onChange={(e) => onChange({ ...value, voice_text: e.target.value })}
          rows={5}
          placeholder="e.g. I'm direct and don't sugarcoat things. I share real numbers and real failures. I hate empty inspiration — every post should give the reader something concrete to use."
          className="w-full px-4 py-3 text-sm bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none resize-none leading-relaxed dark:bg-zinc-800/60 dark:text-zinc-50 dark:placeholder:text-zinc-500"
        />
        <div className="flex items-center gap-3 px-4 py-2.5 bg-zinc-50 border-t border-zinc-100 dark:bg-zinc-800/40 dark:border-zinc-700">
          <span className="text-xs text-zinc-400 dark:text-zinc-500 flex-1">
            Or record yourself — speaking often produces more natural responses.
          </span>

          {state === 'idle' && (
            <motion.button
              type="button"
              onClick={toggle}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-full hover:border-zinc-400 hover:text-zinc-800 dark:text-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-500 dark:hover:text-zinc-100 transition-colors"
            >
              {micIcon}
              Record
            </motion.button>
          )}

          {state === 'recording' && (
            <motion.button
              type="button"
              onClick={toggle}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-red-600 border border-red-200 bg-red-50 dark:text-red-400 dark:border-red-500/30 dark:bg-red-500/10 rounded-full transition-colors"
            >
              <motion.span
                className="w-2 h-2 rounded-full bg-red-500"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
              />
              Stop&nbsp;
              <span className="tabular-nums text-red-500">{formattedTime}</span>
            </motion.button>
          )}

          {state === 'transcribing' && (
            <div className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-zinc-500 border border-zinc-200 dark:text-zinc-400 dark:border-zinc-700 rounded-full">
              <motion.span
                className="w-3 h-3 border border-zinc-400 dark:border-zinc-500 border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
              />
              Transcribing…
            </div>
          )}
        </div>
      </div>

      {/* Style descriptor pills */}
      <div className="space-y-2">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          How would you describe your communication style?{' '}
          <span className="text-zinc-400 dark:text-zinc-500 font-normal">(optional)</span>
        </p>
        <PillSelector
          options={STYLE_OPTIONS}
          selected={value.style_descriptors ?? []}
          multiSelect
          showOtherInput={false}
          onChange={(style_descriptors) => onChange({ ...value, style_descriptors })}
        />
      </div>
    </div>
  )
}
