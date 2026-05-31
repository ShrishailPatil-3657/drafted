"use client"

import * as React from "react"
import Link from "next/link"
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
  LayoutDashboardIcon,
  PenLineIcon,
  CalendarIcon,
  BarChart3Icon,
  Settings2Icon,
} from "lucide-react"

const navMain = [
  { title: "Dashboard", url: "/dashboard", icon: <LayoutDashboardIcon />, exact: true },
  { title: "Editor", url: "/dashboard/editor", icon: <PenLineIcon /> },
  { title: "Calendar", url: "/dashboard/calendar", icon: <CalendarIcon /> },
  { title: "Analytics", url: "/dashboard/analytics", icon: <BarChart3Icon /> },
]

const navSecondary = [
  { title: "Settings", url: "/dashboard/settings", icon: <Settings2Icon /> },
]

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: {
    name: string
    email: string
    avatar?: string
  }
}

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/dashboard" />}
            >
              <div className="flex h-5 w-5 items-center justify-center rounded-md bg-foreground text-background text-[11px] font-bold shrink-0 select-none font-display">
                D
              </div>
              <span className="text-[15px] font-semibold font-display">Drafted</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain items={navMain} />
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={{ name: user.name, email: user.email, avatar: user.avatar ?? "" }} />
      </SidebarFooter>
    </Sidebar>
  )
}
