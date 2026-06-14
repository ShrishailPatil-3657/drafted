"use client"

import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { useTheme } from "next-themes"
import Image from "next/image"

import { createClient } from "@/lib/supabase/client"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  FileTextIcon,
  HomeIcon,
  LightbulbIcon,
  MicIcon,
  ChartBarIcon,
  CalendarIcon,
  Settings2Icon,
  CircleHelpIcon,
} from "lucide-react"

const navSecondary = [
  {
    title: "Settings",
    url: "/dashboard/settings",
    icon: <Settings2Icon />,
  },
  {
    title: "Help",
    url: "/dashboard/help",
    icon: <CircleHelpIcon />,
  },
]

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: {
    name: string
    email: string
    avatar: string
  }
  reviewCount?: number
}

export function AppSidebar({ user, reviewCount = 0, ...props }: AppSidebarProps) {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [liveReviewCount, setLiveReviewCount] = useState(reviewCount)
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)

  useEffect(() => setMounted(true), [])

  // Keep in sync if server re-renders with a new count (e.g. after navigation)
  useEffect(() => setLiveReviewCount(reviewCount), [reviewCount])

  // Supabase realtime: update the badge the moment new review-status posts appear
  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel('sidebar-review-count')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts' },
        async () => {
          // Re-query the actual count rather than doing +1/-1 to stay accurate
          const { data: { user: authUser } } = await supabase.auth.getUser()
          if (!authUser) return
          const { count } = await supabase
            .from('posts')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', authUser.id)
            .eq('status', 'review')
          setLiveReviewCount(count ?? 0)
        }
      )
      .subscribe()

    channelRef.current = channel
    return () => { void supabase.removeChannel(channel) }
  }, [])

  const logoSrc = mounted && resolvedTheme === "dark"
    ? "/drafted-icon-text-dark.png"
    : "/drafted-icon-text-light.png"

  const navMain = [
    {
      title: "Home",
      url: "/dashboard",
      icon: <HomeIcon />,
      exact: true,
    },
    {
      title: "Posts",
      url: "/dashboard/posts",
      icon: <FileTextIcon />,
      badge: liveReviewCount,
    },
    {
      title: "Ideas",
      url: "/dashboard/ideas",
      icon: <LightbulbIcon />,
    },
    {
      title: "Voice Profile",
      url: "/dashboard/voice",
      icon: <MicIcon />,
    },
    {
      title: "Analytics",
      url: "/dashboard/analytics",
      icon: <ChartBarIcon />,
    },
    {
      title: "Calendar",
      url: "/dashboard/calendar",
      icon: <CalendarIcon />,
    },
  ]

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5! h-10"
              render={<a href="/dashboard" />}
            >
              <Image
                src={logoSrc}
                alt="Drafted"
                width={108}
                height={28}
                priority
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
