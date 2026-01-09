"use client";

import { useEffect, useState, useRef } from "react";
import { joinRoom } from "@/app/actions/rooms";
import { toast } from "sonner";
import { ChatBox } from "./ChatBoxSupabase";
import { InvitePanel } from "./InvitePanel";
import { VideoCall } from "./VideoCall";
import { Button } from "@/components/ui/button";
import { UserPlus, Video, Users, Activity, GripVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface RoomContentProps {
  roomId: string;
  roomName: string;
  roomSlug: string;
  inviteCode: string;
  roomType: string;
  hostName: string;
  userId: string;
  userName: string;
  userImage?: string;
}

export default function RoomContent({
  roomId,
  roomName,
  roomSlug,
  inviteCode,
  roomType,
  hostName,
  userId,
  userName,
  userImage,
}: RoomContentProps) {
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [leftWidth, setLeftWidth] = useState(70); // percentage
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Join the room when component mounts
    const handleJoin = async () => {
      try {
        await joinRoom(roomId);
      } catch (error: any) {
        toast.error(error.message || "Failed to join room");
      }
    };

    handleJoin();
  }, [roomId]);

  // Handle mouse move for resizing
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;

      const container = containerRef.current;
      const containerRect = container.getBoundingClientRect();
      const newLeftWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;

      // Clamp between 30% and 80%
      if (newLeftWidth >= 30 && newLeftWidth <= 80) {
        setLeftWidth(newLeftWidth);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      // Use pointer-events to prevent interference with other elements
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      document.body.style.pointerEvents = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      document.body.style.pointerEvents = "";
    };
  }, [isDragging]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Room Header */}
      <div className="px-6 py-4 border-b border-border bg-gradient-to-r from-muted/30 to-background">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{roomName}</h1>
              <div className="flex items-center gap-3 mt-1">
                <div className="flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-green-500" />
                  <span className="text-sm text-muted-foreground">Live</span>
                </div>
                <Separator orientation="vertical" className="h-4" />
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  <span className="text-sm text-muted-foreground">Hosted by {hostName}</span>
                </div>
                <Separator orientation="vertical" className="h-4" />
                <Badge variant="secondary" className="font-mono text-xs">
                  {roomType}
                </Badge>
              </div>
            </div>
          </div>
          <Button onClick={() => setIsInviteOpen(true)} variant="outline" size="sm">
            <UserPlus className="h-4 w-4 mr-2" />
            Invite
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div ref={containerRef} className="flex-1 overflow-hidden flex">
        {/* Main Content Panel */}
        <div 
          className="h-full overflow-auto" 
          style={{ width: `${leftWidth}%` }}
        >
          <div className="h-full p-4">
            <VideoCall roomId={roomId} userId={userId} userName={userName} />
          </div>
        </div>

        {/* Resize Handle */}
        <div
          className={cn(
            "w-1 bg-border/50 hover:bg-primary/50 cursor-col-resize flex items-center justify-center transition-colors relative group",
            isDragging && "bg-primary"
          )}
          onMouseDown={handleMouseDown}
          style={{ pointerEvents: "auto" }}
        >
          <div className="absolute inset-y-0 -left-1 -right-1 z-10" />
          <div className="bg-background border border-border rounded-sm px-0.5 py-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        {/* Chat Panel */}
        <div 
          className="h-full border-l border-border bg-background" 
          style={{ width: `${100 - leftWidth}%`, pointerEvents: "auto" }}
        >
          <ChatBox 
            roomId={roomId} 
            userId={userId} 
            userName={userName}
            userImage={userImage}
          />
        </div>
      </div>

      {/* Invite Dialog */}
      <InvitePanel
        open={isInviteOpen}
        onOpenChange={setIsInviteOpen}
        roomSlug={roomSlug}
        inviteCode={inviteCode}
      />
    </div>
  );
}
