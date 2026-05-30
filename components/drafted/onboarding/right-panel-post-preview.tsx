'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import dynamic from 'next/dynamic'
import type { LottieRefCurrentProps } from 'lottie-react'
import aiDoneData from '@/lib/animations/ai-done.json'
import { GradientOrb } from './gradient-orb'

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

  const showOrb = !hasGenerated || isGenerating
  const orbLabel = hasGenerated
    ? 'Drafting in your voice…'
    : 'Your first post appears at step 3.'

  return (
    <div className="flex flex-col min-h-full justify-center px-8 py-8 pb-28">
      <AnimatePresence mode="wait">
        {showOrb ? (
          <motion.div
            key="orb"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ duration: 0.35, ease: 'easeIn' }}
            className="flex flex-col items-center gap-6"
          >
            <GradientOrb />
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 animate-pulse" />
              <p className="text-zinc-500 text-sm">{orbLabel}</p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="post"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut', delay: 0.1 }}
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
              <p className="text-zinc-100 text-sm leading-[1.85] whitespace-pre-wrap">
                {post}
                {isGenerating && <span className="animate-pulse ml-0.5">▌</span>}
              </p>
            </div>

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
