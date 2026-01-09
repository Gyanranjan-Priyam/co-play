"use client";

import { Users, Video, Music, Monitor, Play, Pause } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import type { Room } from "@/lib/store/dashboard";
import { useRouter } from "next/navigation";

interface ActiveRoomsProps {
  rooms: Room[];
  isLoading?: boolean;
}

export function ActiveRooms({ rooms, isLoading }: ActiveRoomsProps) {
  const router = useRouter();

  if (isLoading) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-4">Active Rooms</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-4" />
                <Skeleton className="h-8 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  if (rooms.length === 0) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-4">Active Rooms</h2>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No active rooms</p>
            <p className="text-sm text-muted-foreground">
              Create a room to get started
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-2xl font-bold mb-4">
        Active Rooms ({rooms.length})
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map((room) => (
          <RoomCard key={room.id} room={room} />
        ))}
      </div>
    </section>
  );
}

function RoomCard({ room }: { room: Room }) {
  const router = useRouter();

  const getRoomIcon = () => {
    switch (room.type) {
      case "WATCH_PARTY":
        return Video;
      case "MUSIC":
        return Music;
      case "SCREEN_SHARE":
        return Monitor;
    }
  };

  const getSourceIcon = () => {
    if (!room.mediaState?.source || room.mediaState.source === "NONE") {
      return null;
    }
    return room.mediaState.isPlaying ? Play : Pause;
  };

  const Icon = getRoomIcon();
  const SourceIcon = getSourceIcon();

  const getStatusColor = () => {
    switch (room.status) {
      case "ACTIVE":
        return room.mediaState?.isPlaying ? "bg-green-500" : "bg-yellow-500";
      case "PAUSED":
        return "bg-yellow-500";
      case "ENDED":
        return "bg-gray-500";
    }
  };

  const hasMedia = room.mediaState?.source && room.mediaState.source !== "NONE";
  const thumbnail = room.mediaState?.mediaThumbnail;

  return (
    <Card className="group hover:shadow-lg transition-all hover:-translate-y-1 overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base truncate">{room.name}</CardTitle>
              <p className="text-xs text-muted-foreground truncate">
                by {room.hostName}
              </p>
            </div>
          </div>
          <div className={`shrink-0 h-2 w-2 rounded-full ${getStatusColor()}`} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Media Preview */}
        {hasMedia && thumbnail ? (
            <div className="relative aspect-video rounded-md overflow-hidden bg-muted group-hover:ring-2 ring-primary/20 transition-all">
                <img src={thumbnail} alt={room.mediaState?.mediaTitle || "Media"} className="object-cover w-full h-full" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/30 transition-colors">
                     {room.mediaState?.isPlaying ? (
                        <div className="p-2 rounded-full bg-background/20 backdrop-blur-sm">
                             <Pause className="h-6 w-6 text-white fill-current" />
                        </div>
                     ) : (
                         <div className="p-2 rounded-full bg-background/20 backdrop-blur-sm">
                            <Play className="h-6 w-6 text-white fill-current" />
                         </div>
                     )}
                </div>
                {/* Title Overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                     <p className="text-xs text-white truncate font-medium">
                        {room.mediaState?.mediaTitle}
                     </p>
                </div>
            </div>
        ) : hasMedia ? (
             <div className="flex items-center gap-2 text-sm p-3 bg-muted/50 rounded-md">
                {SourceIcon && <SourceIcon className="h-4 w-4 text-muted-foreground" />}
                <span className="text-muted-foreground truncate">
                  {room.mediaState?.mediaTitle || "No media"}
                </span>
              </div>
        ) : null}

        {/* Participants */}
        <div className="flex items-center justify-between">
          <div className="flex -space-x-2">
            {room.members.slice(0, 4).map((member, idx) => (
              <Avatar key={member.id} className="h-8 w-8 border-2 border-background">
                <AvatarImage src={member.userImage} alt={member.userName} />
                <AvatarFallback className="text-xs">
                  {member.userName[0]}
                </AvatarFallback>
              </Avatar>
            ))}
            {room.memberCount > 4 && (
              <div className="h-8 w-8 rounded-full bg-muted border-2 border-background flex items-center justify-center">
                <span className="text-xs">+{room.memberCount - 4}</span>
              </div>
            )}
          </div>
          <Badge variant="secondary" className="text-xs">
            {room.memberCount} {room.memberCount === 1 ? "person" : "people"}
          </Badge>
        </div>

        {/* Action */}
        <Button
          className="w-full group-hover:bg-primary/90"
          onClick={() => router.push(`/dashboard/room/${room.slug}`)}
        >
          Join Room
        </Button>
      </CardContent>
    </Card>
  );
}
