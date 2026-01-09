"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@/lib/socket";

type TypedClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<TypedClientSocket | null>(null);

  useEffect(() => {
    // Initialize socket connection
    // Connect directly to the server's Socket.IO instance
    const socket: TypedClientSocket = io({
      path: "/socket.io/",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("connect_error", (error) => {
      setIsConnected(false);
    });

    return () => {
      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
  };
}

// Hook for joining/leaving rooms
export function useSocketRoom(roomId: string | null) {
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket || !isConnected || !roomId) return;

    // Join room
    socket.emit("room:join", roomId);

    return () => {
      // Leave room on cleanup
      socket.emit("room:leave", roomId);
    };
  }, [socket, isConnected, roomId]);

  return { socket, isConnected };
}

// Hook for chat functionality
export function useSocketChat(roomId: string, userName?: string) {
  const { socket, isConnected } = useSocketRoom(roomId);
  const [messages, setMessages] = useState<
    Array<{
      id: string;
      userId: string;
      userName: string;
      message: string;
      timestamp: Date;
    }>
  >([]);

  useEffect(() => {
    if (!socket) return;

    // Listen for new messages
    socket.on("chat:message", (message) => {
      setMessages((prev) => [...prev, message]);
    });

    // Listen for deleted messages
    socket.on("chat:deleted", (messageId) => {
      setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
    });

    return () => {
      socket.off("chat:message");
      socket.off("chat:deleted");
    };
  }, [socket]);

  const sendMessage = (message: string) => {
    if (!socket || !message.trim()) return;
    socket.emit("chat:send", { roomId, message, userName: userName || "Anonymous" });
  };

  const deleteMessage = (messageId: string) => {
    if (!socket) return;
    socket.emit("chat:delete", messageId);
  };

  return {
    messages,
    sendMessage,
    deleteMessage,
    isConnected,
  };
}

// Hook for media synchronization
export function useSocketMedia(roomId: string) {
  const { socket, isConnected } = useSocketRoom(roomId);
  const [syncState, setSyncState] = useState<{
    isPlaying: boolean;
    currentTime: number;
    mediaId: string | null;
    type: "youtube" | "spotify" | null;
  }>({
    isPlaying: false,
    currentTime: 0,
    mediaId: null,
    type: null,
  });

  useEffect(() => {
    if (!socket) return;

    socket.on("media:playing", (data) => {
      setSyncState((prev) => ({
        ...prev,
        isPlaying: true,
        mediaId: data.mediaId,
        type: data.type,
      }));
    });

    socket.on("media:paused", (data) => {
      setSyncState((prev) => ({
        ...prev,
        isPlaying: false,
        mediaId: data.mediaId,
      }));
    });

    socket.on("media:seeked", (data) => {
      setSyncState((prev) => ({
        ...prev,
        currentTime: data.time,
        mediaId: data.mediaId,
      }));
    });

    return () => {
      socket.off("media:playing");
      socket.off("media:paused");
      socket.off("media:seeked");
    };
  }, [socket]);

  const syncPlay = (mediaId: string, type: "youtube" | "spotify") => {
    if (!socket) return;
    socket.emit("media:play", { roomId, mediaId, type });
  };

  const syncPause = (mediaId: string) => {
    if (!socket) return;
    socket.emit("media:pause", { roomId, mediaId });
  };

  const syncSeek = (mediaId: string, time: number) => {
    if (!socket) return;
    socket.emit("media:seek", { roomId, mediaId, time });
  };

  return {
    syncState,
    syncPlay,
    syncPause,
    syncSeek,
    isConnected,
  };
}

// Hook for online users
export function useOnlineUsers() {
  const { socket, isConnected } = useSocket();
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!socket) return;

    socket.on("user:online", (userId) => {
      setOnlineUsers((prev) => new Set(prev).add(userId));
    });

    socket.on("user:offline", (userId) => {
      setOnlineUsers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    });

    return () => {
      socket.off("user:online");
      socket.off("user:offline");
    };
  }, [socket]);

  return {
    onlineUsers: Array.from(onlineUsers),
    isConnected,
  };
}
