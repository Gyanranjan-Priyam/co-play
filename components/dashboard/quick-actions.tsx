"use client";

import { Video, Music, Monitor, Key } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useDashboardStore, type RoomType } from "@/lib/store/dashboard";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { JoinByCodeForm } from "./join-by-code-form";

const roomTypes = [
  {
    type: "WATCH_PARTY" as RoomType,
    title: "Watch Party",
    description: "Stream YouTube videos together",
    icon: Video,
    gradient: "from-purple-500 to-pink-500",
  },
  {
    type: "MUSIC" as RoomType,
    title: "Music Room",
    description: "Listen to Spotify together",
    icon: Music,
    gradient: "from-green-500 to-teal-500",
  },
  {
    type: "SCREEN_SHARE" as RoomType,
    title: "Screen Share",
    description: "Share your screen with others",
    icon: Monitor,
    gradient: "from-blue-500 to-cyan-500",
  },
];

export function QuickActions() {
  const setCreateRoomModalOpen = useDashboardStore(
    (s) => s.setCreateRoomModalOpen
  );
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);

  return (
    <section>
      <h2 className="text-2xl font-bold mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {roomTypes.map((room) => {
          const Icon = room.icon;
          return (
            <Card
              key={room.type}
              className="cursor-pointer transition-all hover:shadow-lg hover:-translate-y-1"
              onClick={() => setCreateRoomModalOpen(true, room.type)}
            >
              <CardContent className="p-6">
                <div
                  className={`h-12 w-12 rounded-lg bg-gradient-to-br ${room.gradient} flex items-center justify-center mb-4`}
                >
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{room.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {room.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
        
        {/* Join by Code Card */}
        <Card
          className="cursor-pointer transition-all hover:shadow-lg hover:-translate-y-1"
          onClick={() => setIsJoinDialogOpen(true)}
        >
          <CardContent className="p-6">
            <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center mb-4">
              <Key className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Join by Code</h3>
            <p className="text-sm text-muted-foreground">
              Enter a 6-digit invite code
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Join by Code Dialog */}
      <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Join Room</DialogTitle>
            <DialogDescription>
              Enter the invite code shared with you
            </DialogDescription>
          </DialogHeader>
          <JoinByCodeForm />
        </DialogContent>
      </Dialog>
    </section>
  );
}
