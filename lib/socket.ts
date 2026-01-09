import { Server as HTTPServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { NextApiResponse } from "next";

export type NextApiResponseWithSocket = NextApiResponse & {
  socket: {
    server: HTTPServer & {
      io?: SocketIOServer;
    };
  };
};

// Socket.IO event types
export interface ServerToClientEvents {
  // User events
  "user:online": (userId: string) => void;
  "user:offline": (userId: string) => void;
  "user:typing": (data: { userId: string; userName: string; roomId: string }) => void;
  
  // Stream events
  "stream:started": (data: { roomId: string; userId: string; userName: string }) => void;
  "stream:ended": (data: { roomId: string; userId: string }) => void;
  "stream:viewer-joined": (data: { roomId: string; viewerCount: number }) => void;
  "stream:viewer-left": (data: { roomId: string; viewerCount: number }) => void;
  
  // Chat events
  "chat:message": (data: { id: string; userId: string; userName: string; message: string; timestamp: Date }) => void;
  "chat:deleted": (messageId: string) => void;
  
  // Media events
  "media:playing": (data: { mediaId: string; type: "youtube" | "spotify"; userId: string }) => void;
  "media:paused": (data: { mediaId: string; userId: string }) => void;
  "media:seeked": (data: { mediaId: string; time: number; userId: string }) => void;
  
  // Video call events
  "call:user-joined": (data: { userId: string; userName: string; socketId: string }) => void;
  "call:user-left": (data: { userId: string; userName: string; socketId: string }) => void;
  "call:offer": (data: { fromId: string; offer: RTCSessionDescriptionInit }) => void;
  "call:answer": (data: { fromId: string; answer: RTCSessionDescriptionInit }) => void;
  "call:ice-candidate": (data: { fromId: string; candidate: RTCIceCandidateInit }) => void;
  "call:toggle-video": (data: { userId: string; enabled: boolean }) => void;
  "call:toggle-audio": (data: { userId: string; enabled: boolean }) => void;
  "call:screen-share-started": (data: { userId: string; userName: string }) => void;
  "call:screen-share-stopped": (data: { userId: string }) => void;
  "call:participants": (data: { participants: Array<{ userId: string; userName: string; socketId: string }> }) => void;
  
  // Notification events
  "notification:new": (data: { id: string; type: string; message: string; timestamp: Date }) => void;
}

export interface ClientToServerEvents {
  // User events
  "user:join": (data: { userId: string; userName: string }) => void;
  "user:leave": (userId: string) => void;
  "user:typing": (data: { roomId: string; userName: string }) => void;
  
  // Room events
  "room:join": (roomId: string) => void;
  "room:leave": (roomId: string) => void;
  
  // Chat events
  "chat:send": (data: { roomId: string; message: string; userName: string }) => void;
  "chat:delete": (messageId: string) => void;
  
  // Media sync events
  "media:play": (data: { roomId: string; mediaId: string; type: "youtube" | "spotify" }) => void;
  "media:pause": (data: { roomId: string; mediaId: string }) => void;
  "media:seek": (data: { roomId: string; mediaId: string; time: number }) => void;
  
  // Video call events
  "call:join": (data: { roomId: string; userId: string; userName: string }) => void;
  "call:leave": (data: { roomId: string; userId: string }) => void;
  "call:offer": (data: { roomId: string; targetId: string; offer: RTCSessionDescriptionInit }) => void;
  "call:answer": (data: { roomId: string; targetId: string; answer: RTCSessionDescriptionInit }) => void;
  "call:ice-candidate": (data: { roomId: string; targetId: string; candidate: RTCIceCandidateInit }) => void;
  "call:toggle-video": (data: { roomId: string; userId: string; enabled: boolean }) => void;
  "call:toggle-audio": (data: { roomId: string; userId: string; enabled: boolean }) => void;
  "call:screen-share-started": (data: { roomId: string; userId: string; userName: string }) => void;
  "call:screen-share-stopped": (data: { roomId: string; userId: string }) => void;
  "call:get-participants": (roomId: string) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  userId: string;
  userName: string;
  rooms: string[];
}

export type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export type TypedServer = SocketIOServer<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

// Initialize Socket.IO server
export function initSocketServer(httpServer: HTTPServer): TypedServer {
  const io = new SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
    path: "/api/socket",
  });

  io.on("connection", (socket: TypedSocket) => {
    console.log(`✅ Client connected: ${socket.id}`);

    // User joins
    socket.on("user:join", (data) => {
      socket.data.userId = data.userId;
      socket.data.userName = data.userName;
      socket.broadcast.emit("user:online", data.userId);
      console.log(`👤 User ${data.userName} (${data.userId}) joined`);
    });

    // User leaves
    socket.on("user:leave", (userId) => {
      socket.broadcast.emit("user:offline", userId);
      console.log(`👤 User ${userId} left`);
    });

    // Join a room (stream, chat room, etc.)
    socket.on("room:join", (roomId) => {
      socket.join(roomId);
      socket.data.rooms = socket.data.rooms || [];
      socket.data.rooms.push(roomId);
      
      // Notify others in the room
      socket.to(roomId).emit("stream:viewer-joined", {
        roomId,
        viewerCount: io.sockets.adapter.rooms.get(roomId)?.size || 0,
      });
      
      console.log(`🚪 Socket ${socket.id} joined room: ${roomId}`);
    });

    // Leave a room
    socket.on("room:leave", (roomId) => {
      socket.leave(roomId);
      socket.data.rooms = socket.data.rooms?.filter((r) => r !== roomId) || [];
      
      // Notify others in the room
      socket.to(roomId).emit("stream:viewer-left", {
        roomId,
        viewerCount: io.sockets.adapter.rooms.get(roomId)?.size || 0,
      });
      
      console.log(`🚪 Socket ${socket.id} left room: ${roomId}`);
    });

    // Chat message
    socket.on("chat:send", (data) => {
      const message = {
        id: `msg_${Date.now()}_${socket.id}`,
        userId: socket.data.userId || "anonymous",
        userName: data.userName || socket.data.userName || "Anonymous",
        message: data.message,
        timestamp: new Date(),
      };
      
      // Broadcast to room
      io.to(data.roomId).emit("chat:message", message);
      console.log(`💬 Chat message in ${data.roomId} from ${message.userName}: ${data.message}`);
    });

    // Media synchronization
    socket.on("media:play", (data) => {
      socket.to(data.roomId).emit("media:playing", {
        mediaId: data.mediaId,
        type: data.type,
        userId: socket.data.userId,
      });
    });

    socket.on("media:pause", (data) => {
      socket.to(data.roomId).emit("media:paused", {
        mediaId: data.mediaId,
        userId: socket.data.userId,
      });
    });

    socket.on("media:seek", (data) => {
      socket.to(data.roomId).emit("media:seeked", {
        mediaId: data.mediaId,
        time: data.time,
        userId: socket.data.userId,
      });
    });

    // User typing indicator
    socket.on("user:typing", (data) => {
      socket.to(data.roomId).emit("user:typing", {
        userId: socket.data.userId || "anonymous",
        userName: data.userName || socket.data.userName || "Anonymous",
        roomId: data.roomId,
      });
    });

    // Disconnect
    socket.on("disconnect", () => {
      // Notify all rooms the user was in
      socket.data.rooms?.forEach((roomId) => {
        socket.to(roomId).emit("stream:viewer-left", {
          roomId,
          viewerCount: io.sockets.adapter.rooms.get(roomId)?.size || 0,
        });
      });

      if (socket.data.userId) {
        socket.broadcast.emit("user:offline", socket.data.userId);
      }

      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

// Helper to get Socket.IO instance
export function getSocketIO(res: NextApiResponseWithSocket): TypedServer | undefined {
  return res.socket.server.io;
}

// Helper to emit to a specific room
export function emitToRoom(
  io: TypedServer,
  roomId: string,
  event: keyof ServerToClientEvents,
  data: any
) {
  io.to(roomId).emit(event as any, data);
}

// Helper to broadcast to all clients
export function broadcast(
  io: TypedServer,
  event: keyof ServerToClientEvents,
  data: any
) {
  io.emit(event as any, data);
}
