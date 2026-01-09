import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

// Create Next.js app
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  // Initialize Socket.IO server
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || `http://${hostname}:${port}`,
      methods: ["GET", "POST"],
      credentials: true,
    },
    // Use default path: /socket.io/
  });

  // Store room viewer counts
  const roomViewers = new Map();
  
  // Store active video call participants per room
  const roomCallParticipants = new Map();

  io.on("connection", (socket) => {
    // User joins
    socket.on("user:join", (data) => {
      socket.data.userId = data.userId;
      socket.data.userName = data.userName;
      socket.broadcast.emit("user:online", data.userId);
    });

    // User leaves
    socket.on("user:leave", (userId) => {
      socket.broadcast.emit("user:offline", userId);
    });

    // Join a room
    socket.on("room:join", (roomId) => {
      socket.join(roomId);
      const roomSize = io.sockets.adapter.rooms.get(roomId)?.size || 0;
      
      // Notify all users in the room about the new viewer count
      io.to(roomId).emit("stream:viewer-joined", {
        roomId,
        viewerCount: roomSize,
      });
    });

    // Leave a room
    socket.on("room:leave", (roomId) => {
      socket.leave(roomId);
      const roomSize = io.sockets.adapter.rooms.get(roomId)?.size || 0;
      
      // Notify all users in the room about the updated viewer count
      io.to(roomId).emit("stream:viewer-left", {
        roomId,
        viewerCount: roomSize,
      });
    });

    // Note: Chat functionality now handled by Supabase Realtime
    // No Socket.IO chat events needed

    // Video call events
    socket.on("call:join", (data) => {
      console.log(`📞 User ${data.userName} (${socket.id}) joining call in room ${data.roomId}`);
      
      // Add user to room call participants
      if (!roomCallParticipants.has(data.roomId)) {
        roomCallParticipants.set(data.roomId, new Map());
      }
      
      const participants = roomCallParticipants.get(data.roomId);
      participants.set(socket.id, {
        userId: data.userId,
        userName: data.userName,
        socketId: socket.id,
      });
      
      // Send existing participants to the new joiner
      const existingParticipants = Array.from(participants.values())
        .filter(p => p.socketId !== socket.id)
        .map(p => ({ userId: p.userId, userName: p.userName, socketId: p.socketId }));
      
      console.log(`📋 Sending ${existingParticipants.length} existing participants to ${data.userName}`);
      
      socket.emit("call:participants", {
        participants: existingParticipants,
      });
      
      // Notify other participants about the new joiner
      console.log(`📢 Notifying room ${data.roomId} about new participant ${data.userName}`);
      socket.to(data.roomId).emit("call:user-joined", {
        userId: data.userId,
        userName: data.userName,
        socketId: socket.id,
      });
      
      console.log(`✅ Call join complete. Total participants in room: ${participants.size}`);
    });

    socket.on("call:leave", (data) => {
      // Remove user from room call participants
      if (roomCallParticipants.has(data.roomId)) {
        const participants = roomCallParticipants.get(data.roomId);
        participants.delete(socket.id);
        
        if (participants.size === 0) {
          roomCallParticipants.delete(data.roomId);
        }
      }
      
      socket.to(data.roomId).emit("call:user-left", {
        userId: data.userId,
        userName: socket.data.userName || data.userName,
        socketId: socket.id,
      });
    });

    socket.on("call:offer", (data) => {
      console.log(`📤 Forwarding offer from ${socket.id} to ${data.targetId}`);
      io.to(data.targetId).emit("call:offer", {
        fromId: socket.id,
        offer: data.offer,
      });
    });

    socket.on("call:answer", (data) => {
      console.log(`📥 Forwarding answer from ${socket.id} to ${data.targetId}`);
      io.to(data.targetId).emit("call:answer", {
        fromId: socket.id,
        answer: data.answer,
      });
    });

    socket.on("call:ice-candidate", (data) => {
      console.log(`🧊 Forwarding ICE candidate from ${socket.id} to ${data.targetId}`);
      io.to(data.targetId).emit("call:ice-candidate", {
        fromId: socket.id,
        candidate: data.candidate,
      });
    });

    socket.on("call:toggle-video", (data) => {
      socket.to(data.roomId).emit("call:toggle-video", {
        userId: data.userId,
        enabled: data.enabled,
      });
    });

    socket.on("call:toggle-audio", (data) => {
      socket.to(data.roomId).emit("call:toggle-audio", {
        userId: data.userId,
        enabled: data.enabled,
      });
    });

    socket.on("call:screen-share-started", (data) => {
      socket.to(data.roomId).emit("call:screen-share-started", {
        userId: data.userId,
        userName: data.userName,
      });
    });

    socket.on("call:screen-share-stopped", (data) => {
      socket.to(data.roomId).emit("call:screen-share-stopped", {
        userId: data.userId,
      });
    });

    // Media sync events
    socket.on("media:play", (data) => {
      socket.to(data.roomId).emit("media:playing", {
        mediaId: data.mediaId,
        type: data.type,
        userId: socket.data.userId || "anonymous",
      });
    });

    socket.on("media:pause", (data) => {
      socket.to(data.roomId).emit("media:paused", {
        mediaId: data.mediaId,
        userId: socket.data.userId || "anonymous",
      });
    });

    socket.on("media:seek", (data) => {
      socket.to(data.roomId).emit("media:seeked", {
        mediaId: data.mediaId,
        time: data.time,
        userId: socket.data.userId || "anonymous",
      });
    });

    // Disconnect
    socket.on("disconnect", () => {
      if (socket.data.userId) {
        socket.broadcast.emit("user:offline", socket.data.userId);
      }
      
      // Clean up call participants
      roomCallParticipants.forEach((participants, roomId) => {
        if (participants.has(socket.id)) {
          const participant = participants.get(socket.id);
          participants.delete(socket.id);
          
          // Notify others in the room
          socket.to(roomId).emit("call:user-left", {
            userId: participant.userId,
            userName: participant.userName,
            socketId: socket.id,
          });
          
          if (participants.size === 0) {
            roomCallParticipants.delete(roomId);
          }
        }
      });
    });
  });

  httpServer
    .once("error", (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`✨ Server ready on http://${hostname}:${port}`);
    });
});
