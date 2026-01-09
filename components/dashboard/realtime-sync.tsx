"use client";

import { useEffect } from "react";
import { useSocket } from "@/hooks/use-socket";
import { useRoomStore, useInviteStore } from "@/lib/store/dashboard";
import { useOnlineUsersStore } from "@/lib/store";

/**
 * Client component that syncs real-time Socket.IO events with Zustand stores
 * This should be placed in the dashboard layout to handle real-time updates
 */
export function RealtimeSync() {
  const { socket, isConnected } = useSocket();
  const { updateRoom, updateRoomMembers, updateMediaState } = useRoomStore();
  const { addInvite, updateInvite } = useInviteStore();
  const { addOnlineUser, removeOnlineUser } = useOnlineUsersStore();

  useEffect(() => {
    if (!socket || !isConnected) return;

    // User presence
    socket.on("user:online", (userId) => {
      addOnlineUser(userId);
    });

    socket.on("user:offline", (userId) => {
      removeOnlineUser(userId);
    });

    // Stream events
    socket.on("stream:started", (data) => {
      updateRoom(data.roomId, {
        status: "ACTIVE",
      });
    });

    socket.on("stream:ended", (data) => {
      updateRoom(data.roomId, {
        status: "ENDED",
      });
    });

    socket.on("stream:viewer-joined", (data) => {
      // Refetch room members (or update count)
      // This is a simplified version
      console.log(`Viewer joined room ${data.roomId}. Count: ${data.viewerCount}`);
    });

    socket.on("stream:viewer-left", (data) => {
      console.log(`Viewer left room ${data.roomId}. Count: ${data.viewerCount}`);
    });

    // Media sync events
    socket.on("media:playing", (data) => {
      // Note: Socket events don't have roomId in this implementation
      // You may need to track the current room or pass roomId differently
      console.log("Media playing:", data);
    });

    socket.on("media:paused", (data) => {
      console.log("Media paused:", data);
    });

    socket.on("media:seeked", (data) => {
      console.log("Media seeked:", data);
    });

    // Notification for new invites
    socket.on("notification:new", (data) => {
      // If it's an invite notification, you could parse and add it
      console.log("New notification:", data);
    });

    return () => {
      socket.off("user:online");
      socket.off("user:offline");
      socket.off("stream:started");
      socket.off("stream:ended");
      socket.off("stream:viewer-joined");
      socket.off("stream:viewer-left");
      socket.off("media:playing");
      socket.off("media:paused");
      socket.off("media:seeked");
      socket.off("notification:new");
    };
  }, [socket, isConnected, addOnlineUser, removeOnlineUser, updateRoom]);

  return null;
}
