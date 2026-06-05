'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import dynamic from 'next/dynamic'
import type { LottieRefCurrentProps } from 'lottie-react'
import aiDoneData from '@/lib/animations/ai-done.json'
import { GradientOrb } from './gradient-orb'

const Lottie = dynamic(() => import('lottie-react'), { ssr: false })

// Each incoming text chunk diffuses in (blur + opacity) rather than snapping in.
// useLayoutEffect tracks the stable/new boundary before paint — no flicker.
function StreamingText({ text, isStreaming }: { text: string; isStreaming: boolean }) {
  const prevRef = useRef('')
  const [stable, setStable] = useState('')
  const [chunk, setChunk] = useState('')
  const [chunkKey, setChunkKey] = useState(0)

  // Splits the streaming `text` prop into a stable prefix + newly-arrived chunk
  // for the typewriter animation. This syncs an external stream into state, so
  // setState here is intended.
  /* eslint-disable react-hooks/set-state-in-effect */
  useLayoutEffect(() => {
    const prev = prevRef.current
    prevRef.current = text

    if (!text) {
      setStable('')
      setChunk('')
      return
    }

    if (text.startsWith(prev)) {
      const added = text.slice(prev.length)
      if (added) {
        setStable(prev)
        setChunk(added)
        setChunkKey((k) => k + 1)
      }
    } else {
      // Complete reset (new generation)
      setStable('')
      setChunk(text)
      setChunkKey((k) => k + 1)
    }
  }, [text])
  /* eslint-enable react-hooks/set-state-in-effect */

  return (
    <p className="text-zinc-100 text-sm leading-[1.85] whitespace-pre-wrap">
      {stable}
      <motion.span
        key={chunkKey}
        initial={{ opacity: 0, filter: 'blur(6px)' }}
        animate={{ opacity: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        {chunk}
      </motion.span>
      {isStreaming && <span className="animate-pulse ml-0.5">▌</span>}
    </p>
  )
}

type Props = {
  currentStep: number
  reactiveMessage: string
  isLoadingMessage: boolean
  isGenerating: boolean
  isRefining: boolean
  post: string
  postBeforeRefinement: string
  strikethroughWords: string[]
  hasGenerated: boolean
  hasPostSample: boolean
  hasPostLength: boolean
  isFinishing: boolean
  isSaved: boolean
  countdown: number
  onContinue: () => void
}

export function RightPanelPostPreview({
  reactiveMessage,
  isLoadingMessage,
  isGenerating,
  isRefining,
  post,
  isFinishing,
  isSaved,
  countdown,
  onContinue,
}: Props) {
  const finishLottieRef = useRef<LottieRefCurrentProps>(null)
  const [localShowLive, setLocalShowLive] = useState(false)

  // Reset to orb each time a new generation starts (syncs external generating
  // state into local view state).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isGenerating) setLocalShowLive(false)
  }, [isGenerating])

  const isStreaming = isGenerating || isRefining
  const hasPost = post.length > 0
  // Live view persists as long as there's post content — not just while streaming
  const showLiveStream = localShowLive && (isStreaming || hasPost)
  // Orb is always the default resting state — only yields to live stream
  const showOrb = !showLiveStream

  if (isFinishing && !isSaved) {
    return (
      <div className="flex flex-col items-center justify-center min-h-full px-10 py-16 gap-8">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <Lottie
            lottieRef={finishLottieRef}
            animationData={aiDoneData}
            loop={false}
            autoplay
            style={{ width: 80, height: 80 }}
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="text-center space-y-2"
        >
          <p className="text-zinc-400 text-xs uppercase tracking-widest font-medium">Almost there</p>
          <h2 className="text-zinc-50 text-2xl font-semibold tracking-tight">Saving your profile.</h2>
          <p className="text-zinc-500 text-sm">One second.</p>
        </motion.div>
      </div>
    )
  }

  if (isFinishing && isSaved) {
    return (
      <div className="flex flex-col min-h-full px-10 py-12 gap-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-4 text-center"
        >
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <Lottie
              lottieRef={finishLottieRef}
              animationData={aiDoneData}
              loop={false}
              autoplay
              style={{ width: 64, height: 64 }}
            />
          </motion.div>
          <div className="space-y-1.5">
            <p className="text-zinc-400 text-xs uppercase tracking-widest font-medium">Voice ready</p>
            <h2 className="text-zinc-50 text-xl font-semibold tracking-tight">This is how you&apos;ll sound.</h2>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
        >
          <p className="text-zinc-100 text-sm leading-[1.85] whitespace-pre-wrap">{post}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-4 space-y-2"
        >
          <p className="text-zinc-400 text-xs font-medium">About this sample</p>
          <p className="text-zinc-500 text-xs leading-relaxed">
            The numbers, names, and specific facts here are illustrative — not from your real profile. This is a preview of your posting style and tone. Everything can be refined from your dashboard at any time.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45 }}
          className="flex flex-col items-center gap-3"
        >
          <button
            onClick={onContinue}
            className="w-full py-3 bg-zinc-50 text-zinc-950 text-sm font-semibold rounded-xl hover:bg-white transition-colors cursor-pointer"
          >
            Continue to Dashboard →
          </button>
          <AnimatePresence mode="wait">
            <motion.p
              key={countdown}
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="text-zinc-600 text-xs"
            >
              {countdown > 0 ? `Continuing automatically in ${countdown}s` : 'Heading to your dashboard…'}
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-full justify-center px-8 py-8 pb-28">
      <AnimatePresence mode="wait">
        {showLiveStream ? (
          <motion.div
            key="live"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="flex flex-col w-full gap-4"
          >
            <div className="flex items-center gap-2">
              {isStreaming && (
                <motion.span
                  className="w-1.5 h-1.5 rounded-full bg-indigo-500 block"
                  animate={{ opacity: [0.4, 1, 0.4], scale: [0.8, 1.15, 0.8] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
              <p className="text-zinc-500 text-xs uppercase tracking-widest font-medium">
                {isStreaming ? 'Writing now' : 'Your post'}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <StreamingText text={post} isStreaming={isStreaming} />
            </div>
            <div className="flex justify-center">
              <button
                onClick={() => setLocalShowLive(false)}
                className="flex items-center gap-1.5 text-zinc-300 text-xs border border-zinc-800 rounded-full px-4 py-2 bg-zinc-900/60 hover:text-zinc-400 hover:border-zinc-700 transition-colors cursor-pointer"
              >
                <span className="text-[10px]">←</span>
                Hide
              </button>
            </div>
          </motion.div>
        ) : showOrb ? (
          <motion.div
            key="orb"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ duration: 0.35, ease: 'easeIn' }}
            className="flex flex-col items-center gap-6"
          >
            <GradientOrb />
            <div className="flex items-center gap-2 h-5">
              {isLoadingMessage ? (
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-zinc-600 block"
                      animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
                    />
                  ))}
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.p
                    key={reactiveMessage}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                    className="text-zinc-500 text-sm"
                  >
                    {reactiveMessage}
                  </motion.p>
                </AnimatePresence>
              )}
            </div>
            {hasPost && (
              <motion.button
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: isStreaming ? 0.6 : 0 }}
                onClick={() => setLocalShowLive(true)}
                className="flex items-center gap-1.5 text-indigo-400 text-xs hover:text-indigo-300 transition-colors cursor-pointer"
              >
                {isStreaming && (
                  <motion.span
                    className="w-1.5 h-1.5 rounded-full bg-indigo-500 block"
                    animate={{ opacity: [0.35, 1, 0.35], scale: [0.8, 1.15, 0.8] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
                Watch it build →
              </motion.button>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
