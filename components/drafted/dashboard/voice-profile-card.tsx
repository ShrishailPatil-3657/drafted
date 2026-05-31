'use client'

import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { useEffect } from 'react'
import { Sparkles, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { Database } from '@/types/supabase'

type VoiceProfile = Database['public']['Tables']['voice_profiles']['Row'] | null

interface VoiceProfileCardProps {
  score: number
  profile: VoiceProfile
}

function getScoreLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: 'Excellent', color: 'text-emerald-400' }
  if (score >= 55) return { label: 'Good', color: 'text-blue-400' }
  if (score > 0) return { label: 'Building', color: 'text-amber-400' }
  return { label: 'Not started', color: 'text-zinc-600' }
}

function getInsight(score: number, profile: VoiceProfile): string {
  if (!profile || score === 0) return 'Complete onboarding to build your voice profile.'
  if (score >= 80) return 'Your voice profile is ready. Posts will sound like you.'
  if (score >= 55) return 'Voice profile active. Publish more posts to sharpen it.'
  return 'Add writing samples to improve voice accuracy.'
}

function VoiceGauge({ score }: { score: number }) {
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const progress = useMotionValue(0)
  const strokeDashoffset = useTransform(progress, (v) => circumference - (v / 100) * circumference)

  useEffect(() => {
    const controls = animate(progress, score, { duration: 1.2, ease: 'easeOut', delay: 0.3 })
    return controls.stop
  }, [score, progress])

  const { label, color } = getScoreLabel(score)

  return (
    <div className="relative flex items-center justify-center w-[88px] h-[88px] shrink-0">
      <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
        <circle
          cx="44" cy="44" r={radius}
          fill="none"
          stroke="#27272a"
          strokeWidth="5"
        />
        <motion.circle
          cx="44" cy="44" r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ strokeDashoffset }}
          className={score >= 80 ? 'text-emerald-500' : score >= 55 ? 'text-blue-500' : score > 0 ? 'text-amber-500' : 'text-zinc-700'}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-zinc-50 text-xl font-display font-medium tabular-nums leading-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {score}
        </motion.span>
        <span className="text-zinc-600 text-[9px] uppercase tracking-wider leading-none mt-0.5">%</span>
      </div>
    </div>
  )
}

export function VoiceProfileCard({ score, profile }: VoiceProfileCardProps) {
  const { label, color } = getScoreLabel(score)
  const insight = getInsight(score, profile)

  return (
    <motion.div
      className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-4 backdrop-blur-sm h-full"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <div className="flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-zinc-500" />
        <span className="text-zinc-500 text-xs font-medium uppercase tracking-wider">Voice profile</span>
      </div>

      <div className="flex items-center gap-4 flex-1">
        <VoiceGauge score={score} />
        <div className="flex flex-col gap-1 min-w-0">
          <span className={`text-sm font-medium ${color}`}>{label}</span>
          <p className="text-zinc-500 text-xs leading-relaxed">{insight}</p>
        </div>
      </div>

      <Link
        href="/onboarding"
        className="flex items-center gap-1.5 text-zinc-600 hover:text-zinc-400 text-xs transition-colors group"
      >
        <span>{score === 0 ? 'Complete setup' : 'Refine profile'}</span>
        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
      </Link>
    </motion.div>
  )
}
