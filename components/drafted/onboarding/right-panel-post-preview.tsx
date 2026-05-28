'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import dynamic from 'next/dynamic'
import type { LottieRefCurrentProps } from 'lottie-react'
import aiWritingData from '@/lib/animations/ai-writing.json'
import aiDoneData from '@/lib/animations/ai-done.json'

const Lottie = dynamic(() => import('lottie-react'), { ssr: false })

type Props = {
  isGenerating: boolean
  post: string
  hasGenerated: boolean
  hasPostSample: boolean
}

export function RightPanelPostPreview({ isGenerating, post, hasGenerated, hasPostSample }: Props) {
  const lottieRef = useRef<LottieRefCurrentProps>(null)

  useEffect(() => {
    if (!isGenerating && post) {
      const t = setTimeout(() => lottieRef.current?.stop(), 1200)
      return () => clearTimeout(t)
    }
  }, [isGenerating, post])

  return (
    <div className="flex flex-col h-full justify-center px-8 py-8 overflow-y-auto">
      <AnimatePresence mode="wait">
        {!hasGenerated ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <div className="flex items-center gap-2 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 animate-pulse" />
              <p className="text-zinc-500 text-sm">Your first post appears at step 3.</p>
            </div>
            <div className="space-y-2.5">
              {[85, 92, 70, 88, 55, 78].map((w, i) => (
                <motion.div
                  key={i}
                  className="h-2.5 bg-zinc-800 rounded-full"
                  style={{ width: `${w}%` }}
                  animate={{ opacity: [0.2, 0.5, 0.2] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: i * 0.18,
                    ease: 'easeInOut',
                  }}
                />
              ))}
            </div>
            <div className="mt-6 space-y-2.5">
              {[60, 80, 45].map((w, i) => (
                <motion.div
                  key={i}
                  className="h-2.5 bg-zinc-800 rounded-full"
                  style={{ width: `${w}%` }}
                  animate={{ opacity: [0.2, 0.5, 0.2] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: 1.4 + i * 0.18,
                    ease: 'easeInOut',
                  }}
                />
              ))}
            </div>
            <p className="text-zinc-600 text-xs mt-8">More answers = sharper voice.</p>
          </motion.div>
        ) : isGenerating ? (
          <motion.div
            key="generating"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center justify-center gap-4"
          >
            <Lottie
              animationData={aiWritingData}
              loop
              autoplay
              style={{ width: 80, height: 40 }}
            />
            <p className="text-zinc-500 text-sm">Drafting in your voice…</p>
          </motion.div>
        ) : (
          <motion.div
            key="post"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="space-y-4"
          >
            <div className="flex items-center gap-2 mb-4">
              <Lottie
                lottieRef={lottieRef}
                animationData={aiDoneData}
                loop={false}
                autoplay
                style={{ width: 28, height: 28 }}
              />
              <p className="text-zinc-400 text-xs uppercase tracking-widest font-medium">
                Your post
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <p className="text-zinc-100 text-sm leading-relaxed whitespace-pre-wrap">
                {post}
                {isGenerating && <span className="animate-pulse ml-0.5">▌</span>}
              </p>
            </div>

            {/* Smart nudge — shown only when no writing sample was provided */}
            <AnimatePresence>
              {!hasPostSample && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                  className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3"
                >
                  <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-zinc-500 shrink-0" />
                  <p className="text-zinc-500 text-xs leading-relaxed">
                    Rough draft — add a writing sample in the last step to sharpen voice accuracy.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="text-zinc-600 text-xs">Keeps improving as you answer more.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
