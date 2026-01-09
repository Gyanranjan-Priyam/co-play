"use client";

import { ReactNode } from "react";
import { TopBar } from "./top-bar";
import { Sidebar } from "./sidebar";
import { RealtimeSync } from "./realtime-sync";

interface DashboardLayoutProps {
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export function DashboardLayout({ children, user }: DashboardLayoutProps) {
  return (
    <div className="h-screen flex flex-col bg-background relative overflow-hidden text-foreground selection:bg-primary/30">
        {/* Ambient Background */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/15 via-background to-background pointer-events-none -z-10" />
        <div className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-background to-transparent pointer-events-none -z-10" />

      <TopBar user={user} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto relative scroll-smooth scrollbar-thin scrollbar-thumb-secondary scrollbar-track-transparent">
          {children}
        </main>
      </div>
      {/* Real-time event sync */}
      <RealtimeSync />
    </div>
  );
}
