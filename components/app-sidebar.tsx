"use client"

import * as React from "react"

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
  PenLineIcon,
  InboxIcon,
  FileTextIcon,
  MicIcon,
  ChartBarIcon,
  CalendarIcon,
  Settings2Icon,
  CircleHelpIcon,
} from "lucide-react"

const navMain = [
  {
    title: "Create Post",
    url: "/dashboard/create",
    icon: <PenLineIcon />,
  },
  {
    title: "Review",
    url: "/dashboard/review",
    icon: <InboxIcon />,
  },
  {
    title: "My Posts",
    url: "/dashboard/posts",
    icon: <FileTextIcon />,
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
}

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<a href="/dashboard" />}
            >
              <span className="font-display text-base font-semibold tracking-tight">Drafted OS</span>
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
