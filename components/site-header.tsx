"use client"

import { usePathname } from "next/navigation"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { ThemeToggle } from "@/components/drafted/theme-toggle"

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/editor": "Editor",
  "/dashboard/calendar": "Calendar",
  "/dashboard/analytics": "Analytics",
  "/dashboard/settings": "Settings",
}

function deriveTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  const match = Object.keys(pageTitles).find(
    (k) => k !== "/dashboard" && pathname.startsWith(k)
  )
  return (match && pageTitles[match]) ? pageTitles[match]! : "Dashboard"
}

export function SiteHeader() {
  const pathname = usePathname()
  const title = deriveTitle(pathname)

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-1 px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <span className="text-sm font-medium text-foreground">{title}</span>
        <div className="ml-auto flex items-center">
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
