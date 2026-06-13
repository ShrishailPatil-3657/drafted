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
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden">
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pb-[env(safe-area-inset-bottom)] pt-1.5">
        {TABS.map((tab) => {
          const active = tab.exact ? pathname === tab.url : pathname.startsWith(tab.url)
          const Icon = tab.icon
          return (
            <Link
              key={tab.title}
              href={tab.url}
              className={`flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-medium transition-colors ${
                active ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <span
                className={`grid size-8 place-items-center rounded-lg transition-colors ${
                  active ? "bg-primary/15 text-primary" : ""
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
