'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  PenLine,
  Calendar,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

interface SidebarProps {
  firstName: string
  fullName: string
  email: string
}

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'Editor', href: '/dashboard/editor', icon: PenLine, exact: false },
  { label: 'Calendar', href: '/dashboard/calendar', icon: Calendar, exact: false },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3, exact: false },
]

const EXPANDED = 232
const COLLAPSED = 64

function getInitials(fullName: string, email: string): string {
  if (fullName.trim()) {
    return fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
  }
  return (email[0] ?? 'U').toUpperCase()
}

interface NavItemRowProps {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  isActive: boolean
  collapsed: boolean
}

function NavItemRow({ label, href, icon: Icon, isActive, collapsed }: NavItemRowProps) {
  return (
    <div className="relative group/navitem">
      <Link href={href} prefetch={false}>
        <motion.div
          className={[
            'flex items-center rounded-lg transition-colors duration-150 cursor-pointer select-none',
            collapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-2.5 py-2',
            isActive
              ? 'bg-zinc-800 text-zinc-50'
              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50',
          ].join(' ')}
          whileHover={{ x: collapsed ? 0 : 1 }}
          transition={{ duration: 0.1 }}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <AnimatePresence mode="wait">
            {!collapsed && (
              <motion.span
                key={`nav-label-${href}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.14 }}
                className="text-sm font-medium whitespace-nowrap"
              >
                {label}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </Link>

      {collapsed && (
        <div
          className="
            absolute left-full ml-3 top-1/2 -translate-y-1/2
            px-2.5 py-1.5 bg-zinc-900 border border-zinc-700/80
            text-zinc-200 text-xs font-medium rounded-lg
            whitespace-nowrap shadow-xl z-50
            pointer-events-none
            opacity-0 group-hover/navitem:opacity-100
            transition-opacity duration-150
          "
        >
          {label}
        </div>
      )}
    </div>
  )
}

export function Sidebar({ firstName, fullName, email }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const initials = getInitials(fullName, email)

  return (
    <motion.aside
      animate={{ width: collapsed ? COLLAPSED : EXPANDED }}
      transition={{ type: 'spring', stiffness: 280, damping: 28 }}
      className="relative flex flex-col shrink-0 overflow-visible bg-zinc-950 border-r border-zinc-800/60 h-screen z-10"
    >
      {/* Inner clip for overflow-hidden (keeps expand button visible) */}
      <div className="flex flex-col h-full overflow-hidden">

        {/* Header: logo + collapse toggle */}
        <div
          className={[
            'flex items-center h-14 border-b border-zinc-800/60 px-4 shrink-0',
            collapsed ? 'justify-center' : 'justify-between',
          ].join(' ')}
        >
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0 overflow-hidden">
            <div className="w-7 h-7 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
              <span className="text-zinc-950 text-xs font-display font-bold leading-none select-none">
                D
              </span>
            </div>
            <AnimatePresence mode="wait">
              {!collapsed && (
                <motion.span
                  key="wordmark"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.15 }}
                  className="font-display font-medium text-zinc-50 text-[15px] whitespace-nowrap overflow-hidden"
                >
                  Drafted
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          <AnimatePresence>
            {!collapsed && (
              <motion.button
                key="collapse-btn"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setCollapsed(true)}
                className="w-6 h-6 rounded-md flex items-center justify-center text-zinc-600 hover:text-zinc-400 hover:bg-zinc-800 transition-colors shrink-0"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Draft CTA */}
        <div className="p-3 shrink-0">
          <Link href="/dashboard/editor" prefetch={false}>
            <motion.div
              className={[
                'flex items-center bg-zinc-50 hover:bg-white text-zinc-950',
                'rounded-xl font-medium text-sm transition-colors cursor-pointer',
                collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3.5 py-2.5',
              ].join(' ')}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
            >
              <PenLine className="w-4 h-4 shrink-0" />
              <AnimatePresence mode="wait">
                {!collapsed && (
                  <motion.span
                    key="cta-text"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ duration: 0.14 }}
                    className="whitespace-nowrap"
                  >
                    Draft a post
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-1 space-y-0.5 overflow-y-auto">
          <AnimatePresence>
            {!collapsed && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="text-[10px] uppercase tracking-widest text-zinc-600 px-2 pb-1.5 pt-1 select-none"
              >
                Menu
              </motion.p>
            )}
          </AnimatePresence>

          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href)

            return (
              <NavItemRow
                key={item.href}
                label={item.label}
                href={item.href}
                icon={item.icon}
                isActive={isActive}
                collapsed={collapsed}
              />
            )
          })}
        </nav>

        {/* Footer: Settings + user */}
        <div className="px-2 pb-3 pt-2 border-t border-zinc-800/60 space-y-0.5 shrink-0">
          <NavItemRow
            label="Settings"
            href="/dashboard/settings"
            icon={Settings}
            isActive={pathname === '/dashboard/settings'}
            collapsed={collapsed}
          />

          {/* User profile */}
          <div
            className={[
              'flex items-center rounded-xl p-2 hover:bg-zinc-800/50 transition-colors cursor-pointer',
              collapsed ? 'justify-center' : 'gap-3',
            ].join(' ')}
          >
            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0">
              <span className="text-zinc-300 text-[11px] font-medium select-none">
                {initials}
              </span>
            </div>
            <AnimatePresence mode="wait">
              {!collapsed && (
                <motion.div
                  key="user-info"
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.14 }}
                  className="flex flex-col min-w-0 overflow-hidden"
                >
                  <span className="text-zinc-300 text-xs font-medium truncate">{firstName}</span>
                  <span className="text-zinc-600 text-[10px] truncate">{email}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Expand button — positioned outside clip area */}
      <AnimatePresence>
        {collapsed && (
          <motion.button
            initial={{ opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.75 }}
            transition={{ duration: 0.15 }}
            onClick={() => setCollapsed(false)}
            className="
              absolute top-[17px] -right-3
              w-6 h-6 rounded-full
              bg-zinc-900 border border-zinc-700
              flex items-center justify-center
              text-zinc-500 hover:text-zinc-300
              transition-colors shadow-md z-20
            "
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-3 h-3" />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.aside>
  )
}
