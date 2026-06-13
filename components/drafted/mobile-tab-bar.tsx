"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { MicIcon, FileTextIcon, LightbulbIcon, CalendarIcon, ChartBarIcon } from "lucide-react"

/**
 * Mobile-only bottom navigation. The phone is the capture device, so the tabs
 * lead with Capture and demote analytics to the last slot. Hidden on md+, where
 * the desktop sidebar takes over.
 */
const TABS = [
  { title: "Capture", url: "/dashboard", icon: MicIcon, exact: true },
  { title: "Posts", url: "/dashboard/posts", icon: FileTextIcon, exact: false },
  { title: "Ideas", url: "/dashboard/ideas", icon: LightbulbIcon, exact: false },
  { title: "Calendar", url: "/dashboard/calendar", icon: CalendarIcon, exact: false },
  { title: "Stats", url: "/dashboard/analytics", icon: ChartBarIcon, exact: false },
]

export function MobileTabBar() {
  const pathname = usePathname()

  return (
    // Fixed wrapper pinned to the bottom; only the inner pill catches taps so the
    // glass "floats" over content. Safe-area padding keeps it clear of the home
    // indicator on notched phones.
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 md:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <div className="pointer-events-auto mx-3 flex max-w-md items-stretch justify-around gap-1 rounded-[1.75rem] border border-white/10 bg-background/55 px-1.5 py-1.5 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.5)] backdrop-blur-2xl backdrop-saturate-150 sm:mx-auto">
        {TABS.map((tab) => {
          const active = tab.exact ? pathname === tab.url : pathname.startsWith(tab.url)
          const Icon = tab.icon
          return (
            <Link
              key={tab.title}
              href={tab.url}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-[1.25rem] py-1.5 text-[10px] font-medium transition-colors ${
                active ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <span
                className={`grid size-9 place-items-center rounded-2xl transition-all duration-200 ${
                  active
                    ? "bg-primary/15 text-primary ring-1 ring-inset ring-primary/20"
                    : "text-muted-foreground"
                }`}
              >
                <Icon className="size-[18px]" />
              </span>
              {tab.title}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
