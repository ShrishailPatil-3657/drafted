'use client'

import { motion } from 'framer-motion'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { PenLine } from 'lucide-react'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/editor': 'Editor',
  '/dashboard/calendar': 'Calendar',
  '/dashboard/analytics': 'Analytics',
  '/dashboard/settings': 'Settings',
}

function deriveTitle(pathname: string): string {
  return pageTitles[pathname] ?? pageTitles[Object.keys(pageTitles).find((k) => pathname.startsWith(k + '/')) ?? ''] ?? 'Dashboard'
}

export function DashboardTopBar() {
  const pathname = usePathname()
  const title = deriveTitle(pathname)

  return (
    <motion.header
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="h-14 shrink-0 flex items-center justify-between px-5 border-b border-zinc-800/60 bg-zinc-950"
    >
      <div className="flex items-center gap-2 text-sm">
        <span className="text-zinc-600">/</span>
        <span className="text-zinc-300 font-medium">{title}</span>
      </div>

      <Link href="/dashboard/editor" prefetch={false}>
        <motion.div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 text-sm font-medium transition-colors cursor-pointer"
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.985 }}
        >
          <PenLine className="w-3.5 h-3.5" />
          Draft a post
        </motion.div>
      </Link>
    </motion.header>
  )
}
