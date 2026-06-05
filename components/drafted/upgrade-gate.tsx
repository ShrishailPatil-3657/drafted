'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { LockIcon } from 'lucide-react'

interface UpgradeGateProps {
  postsGenerated: number
  limit: number
}

export function UpgradeGate({ postsGenerated, limit }: UpgradeGateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center space-y-6">
      <div className="h-14 w-14 rounded-2xl bg-zinc-800 flex items-center justify-center">
        <LockIcon className="h-6 w-6 text-zinc-400" />
      </div>
      <div className="space-y-2 max-w-sm">
        <h2 className="text-xl font-semibold text-zinc-50 tracking-tight">
          Your {limit} free posts are up
        </h2>
        <p className="text-sm text-zinc-400">
          You&apos;ve generated {postsGenerated} posts. Upgrade to keep writing — unlimited posts, same voice, no friction.
        </p>
      </div>
      <Link href="/pricing">
        <Button className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200 font-medium px-6">
          Upgrade to continue
        </Button>
      </Link>
      <p className="text-xs text-zinc-600">
        $97/month · Cancel any time · No contracts
      </p>
    </div>
  )
}
