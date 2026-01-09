"use client"

import * as React from "react"
import {
  IconHome,
  IconVideo,
  IconMusic,
  IconDeviceDesktop,
  IconSettings,
  IconHelp,
  IconUserCircle,
  IconClock,
} from "@tabler/icons-react"
import { Video, Play } from "lucide-react"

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

interface User {
  id: string
  name: string
  email: string
  image?: string | null
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user?: User
}

const getNavData = (user?: User) => ({
  user: {
    name: user?.name || "Guest",
    email: user?.email || "",
    avatar: user?.image || "/avatars/default.jpg",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: IconHome,
    },
    {
      title: "My Rooms",
      url: "/dashboard?filter=my-rooms",
      icon: IconVideo,
    },
    {
      title: "Recent Activity",
      url: "/dashboard?section=recent",
      icon: IconClock,
    },
  ],
  quickActions: [
    {
      title: "Watch Party",
      icon: IconVideo,
      url: "#",
      action: "create-watch-party",
    },
    {
      title: "Music Room",
      icon: IconMusic,
      url: "#",
      action: "create-music",
    },
    {
      title: "Screen Share",
      icon: IconDeviceDesktop,
      url: "#",
      action: "create-screen-share",
    },
  ],
  navSecondary: [
    {
      title: "Profile",
      url: "/dashboard/profile",
      icon: IconUserCircle,
    },
    {
      title: "Settings",
      url: "/dashboard/settings",
      icon: IconSettings,
    },
    {
      title: "Get Help",
      url: "/help",
      icon: IconHelp,
    },
  ],
})

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const data = getNavData(user)
  
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <a href="/dashboard">
                <Video className="!size-5" />
                <span className="text-base font-semibold">StreamSync</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
