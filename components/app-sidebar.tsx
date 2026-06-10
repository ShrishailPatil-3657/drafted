"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import Image from "next/image"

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
    url: "mailto:shrishail3657@gmail.com",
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
  useEffect(() => setMounted(true), [])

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
      badge: reviewCount,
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
