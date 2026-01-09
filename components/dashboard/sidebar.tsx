"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Plus, 
  Users, 
  Mail, 
  Settings,
  Video,
  Music,
  Monitor
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useInviteStore } from "@/lib/store/dashboard";
import { Separator } from "@/components/ui/separator";
import { Menu } from "lucide-react";
import { useState } from "react";

const mainNavItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Create Room",
    href: "/dashboard/create",
    icon: Plus,
  },
  {
    title: "My Rooms",
    href: "/dashboard/rooms",
    icon: Users,
  },
  {
    title: "Invites",
    href: "/dashboard/invites",
    icon: Mail,
    showBadge: true,
  },
];

const bottomNavItems = [
  {
    title: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
  },
];

interface SidebarContentProps {
  className?: string;
  onNavigate?: () => void;
}

function SidebarContent({ className, onNavigate }: SidebarContentProps) {
  const pathname = usePathname();
  const pendingCount = useInviteStore((s) => s.pendingCount);

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Main navigation */}
      <nav className="flex-1 space-y-2 p-4">
        {mainNavItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Button
              key={item.href}
              variant="ghost"
              className={cn(
                "w-full justify-start relative overflow-hidden transition-all duration-300",
                isActive 
                  ? "bg-sidebar-primary/10 text-sidebar-primary hover:bg-sidebar-primary/20 hover:text-sidebar-primary shadow-[inset_3px_0_0_0_var(--sidebar-primary)]" 
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
              )}
              onClick={onNavigate}
              asChild
            >
              <Link href={item.href} className="flex items-center gap-3">
                <Icon className={cn("h-4 w-4", isActive && "text-sidebar-primary")} />
                <span className="font-medium">{item.title}</span>
                {item.showBadge && pendingCount > 0 && (
                  <Badge variant="destructive" className="ml-auto h-5 px-1.5 min-w-5 flex items-center justify-center">
                    {pendingCount}
                  </Badge>
                )}
                {isActive && (
                   <div className="absolute inset-0 bg-gradient-to-r from-sidebar-primary/10 to-transparent opacity-50 pointer-events-none" />
                )}
              </Link>
            </Button>
          );
        })}

        <div className="py-2">
          <Separator className="bg-sidebar-border" />
        </div>

        {/* Quick actions */}
        <div className="space-y-1">
          <p className="text-xs font-semibold text-muted-foreground px-4 mb-2 uppercase tracking-wider opacity-70">
            Quick Create
          </p>
          {[
            { type: "watch", icon: Video, label: "Watch Party" },
            { type: "music", icon: Music, label: "Music Room" },
            { type: "screen", icon: Monitor, label: "Screen Share" },
          ].map((action) => (
            <Button
              key={action.type}
              variant="ghost"
              size="sm"
              className="w-full justify-start text-xs text-muted-foreground hover:text-foreground pl-8 relative"
              onClick={onNavigate}
              asChild
            >
              <Link href={`/dashboard/create?type=${action.type}`}>
                 <div className="absolute left-4 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-sidebar-ring opacity-50" />
                <action.icon className="mr-2 h-3 w-3" />
                {action.label}
              </Link>
            </Button>
          ))}
        </div>
      </nav>

      {/* Bottom navigation */}
      <div className="p-4 mt-auto">
        {bottomNavItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Button
              key={item.href}
              variant="ghost"
              className={cn(
                "w-full justify-start text-muted-foreground hover:text-foreground",
                isActive && "text-foreground bg-sidebar-accent"
              )}
              onClick={onNavigate}
              asChild
            >
              <Link href={item.href}>
                <Icon className="mr-2 h-4 w-4" />
                {item.title}
              </Link>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="w-64 border-r border-sidebar-border bg-sidebar/50 backdrop-blur-xl hidden md:flex flex-col z-40">
      <SidebarContent />
    </aside>
  );
}

export function MobileSidebar() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden mr-2">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle sidebar</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-72">
        <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
        <div className="h-full py-4">
            <div className="px-4 mb-4 flex items-center gap-2">
               <div className="h-6 w-6 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500" />
               <span className="font-bold text-lg">StreamHub</span>
            </div>
            <SidebarContent onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
