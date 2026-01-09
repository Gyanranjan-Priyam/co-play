"use client";

import { useState, useEffect, useRef } from "react";
import { useSocketRoom } from "@/hooks/use-socket";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Monitor, 
  MonitorOff,
  Phone,
  PhoneOff,
  Users,
  Maximize2,
  Minimize2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface VideoCallProps {
  roomId: string;
  userId: string;
  userName: string;
}

interface Participant {
  id: string;
  name: string;
  stream?: MediaStream;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  isScreenSharing: boolean;
}

export function VideoCall({ roomId, userId, userName }: VideoCallProps) {
  const { socket, isConnected } = useSocketRoom(roomId);
  const [isInCall, setIsInCall] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [participants, setParticipants] = useState<Map<string, Participant>>(new Map());
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  // WebRTC configuration
  const rtcConfig: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  // Stop all media tracks
  const stopAllTracks = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
        console.log(`Stopped ${track.kind} track`);
      });
      localStreamRef.current = null;
    }
    
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      screenStreamRef.current = null;
    }
    
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  };

  // Start local media stream
  const startLocalStream = async () => {
    try {
      // Stop any existing streams first
      stopAllTracks();
      
      console.log("Requesting camera and microphone access...");
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      console.log("Got media stream with tracks:", stream.getTracks().map(t => `${t.kind}: ${t.label}`));
      
      localStreamRef.current = stream;
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      return stream;
    } catch (error: any) {
      console.error("Media stream error:", error);
      
      let errorMessage = "Failed to access camera/microphone.";
      
      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        errorMessage = "Camera/microphone permission denied. Please allow access in your browser settings.";
      } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
        errorMessage = "No camera or microphone found. Please connect a device.";
      } else if (error.name === "NotReadableError" || error.name === "TrackStartError") {
        errorMessage = "Camera/microphone is already in use. Please close other tabs/apps using it and try again.";
      } else if (error.name === "OverconstrainedError" || error.name === "ConstraintNotSatisfiedError") {
        errorMessage = "Camera/microphone doesn't meet the requirements.";
      } else if (error.name === "TypeError") {
        errorMessage = "Invalid media constraints.";
      } else if (error.name === "AbortError") {
        errorMessage = "Media request was aborted.";
      }
      
      toast.error(errorMessage);
      throw error;
    }
  };

  // Start screen sharing
  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      screenStreamRef.current = screenStream;

      // Notify other participants
      if (socket && isConnected) {
        socket.emit("call:screen-share-started", {
          roomId,
          userId,
          userName,
        });
      }

      // Replace video track with screen share track
      const videoTrack = screenStream.getVideoTracks()[0];
      
      peerConnectionsRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      });

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screenStream;
      }

      // Handle screen share stop
      videoTrack.onended = () => {
        stopScreenShare();
      };

      setIsScreenSharing(true);
      toast.success("Screen sharing started");
    } catch (error) {
      toast.error("Failed to start screen sharing");
    }
  };

  // Stop screen sharing
  const stopScreenShare = async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }

    // Switch back to camera
    if (localStreamRef.current && isVideoEnabled) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      
      peerConnectionsRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (sender && videoTrack) {
          sender.replaceTrack(videoTrack);
        }
      });

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
    }

    if (socket && isConnected) {
      socket.emit("call:screen-share-stopped", {
        roomId,
        userId,
      });
    }

    setIsScreenSharing(false);
    toast.info("Screen sharing stopped");
  };

  // Toggle video
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
        
        if (socket && isConnected) {
          socket.emit("call:toggle-video", {
            roomId,
            userId,
            enabled: videoTrack.enabled,
          });
        }
      }
    }
  };

  // Toggle audio
  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
        
        if (socket && isConnected) {
          socket.emit("call:toggle-audio", {
            roomId,
            userId,
            enabled: audioTrack.enabled,
          });
        }
      }
    }
  };

  // Create peer connection
  const createPeerConnection = (participantId: string): RTCPeerConnection => {
    console.log("Creating peer connection for:", participantId);
    
    const pc = new RTCPeerConnection(rtcConfig);

    // Add local stream tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        console.log(`Adding ${track.kind} track to peer connection`);
        pc.addTrack(track, localStreamRef.current!);
      });
    } else {
      console.error("No local stream available when creating peer connection");
    }

    // Handle remote stream
    pc.ontrack = (event) => {
      console.log("Received remote track:", event.track.kind, "from:", participantId);
      
      setParticipants((prev) => {
        const updated = new Map(prev);
        const participant = updated.get(participantId);
        if (participant) {
          participant.stream = event.streams[0];
          updated.set(participantId, participant);
        }
        return updated;
      });
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socket && isConnected) {
        console.log("Sending ICE candidate to:", participantId);
        socket.emit("call:ice-candidate", {
          roomId,
          targetId: participantId,
          candidate: event.candidate,
        });
      }
    };
    
    // Connection state monitoring
    pc.onconnectionstatechange = () => {
      console.log(`Connection state for ${participantId}:`, pc.connectionState);
    };
    
    pc.oniceconnectionstatechange = () => {
      console.log(`ICE connection state for ${participantId}:`, pc.iceConnectionState);
    };

    peerConnectionsRef.current.set(participantId, pc);
    return pc;
  };

  // Join call
  const joinCall = async () => {
    try {
      const stream = await startLocalStream();
      
      if (!stream) {
        throw new Error("Failed to get media stream");
      }
      
      setIsInCall(true);

      if (socket && isConnected) {
        socket.emit("call:join", {
          roomId,
          userId,
          userName,
        });
      }

      toast.success("Joined video call");
    } catch (error) {
      console.error("Join call error:", error);
      toast.error("Failed to join call. Please check camera/microphone permissions.");
    }
  };

  // Leave call
  const leaveCall = () => {
    console.log("Leaving call...");
    
    // Stop all tracks
    stopAllTracks();

    // Close all peer connections
    peerConnectionsRef.current.forEach((pc, participantId) => {
      console.log("Closing peer connection for:", participantId);
      pc.close();
    });
    peerConnectionsRef.current.clear();

    // Clear participants
    setParticipants(new Map());
    setIsInCall(false);
    setIsScreenSharing(false);

    if (socket && isConnected) {
      socket.emit("call:leave", {
        roomId,
        userId,
      });
    }

    toast.info("Left video call");
  };

  // Socket event listeners
  useEffect(() => {
    if (!socket || !isConnected) return;

    // User joined call
    socket.on("call:user-joined", async (data: { userId: string; userName: string; socketId: string }) => {
      console.log("User joined call:", data);
      
      if (data.socketId === socket.id) {
        console.log("Ignoring self join event");
        return;
      }

      toast.info(`${data.userName} joined the call`);
      
      setParticipants((prev) => {
        const updated = new Map(prev);
        updated.set(data.socketId, {
          id: data.userId,
          name: data.userName,
          isVideoEnabled: true,
          isAudioEnabled: true,
          isScreenSharing: false,
        });
        return updated;
      });

      // Create offer for new participant
      if (isInCall && localStreamRef.current) {
        console.log("Creating offer for new participant:", data.socketId);
        const pc = createPeerConnection(data.socketId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        socket.emit("call:offer", {
          roomId,
          targetId: data.socketId,
          offer,
        });
        console.log("Offer sent to:", data.socketId);
      }
    });

    // Received offer
    socket.on("call:offer", async (data: { fromId: string; offer: RTCSessionDescriptionInit }) => {
      console.log("Received offer from:", data.fromId);
      
      const pc = createPeerConnection(data.fromId);
      await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit("call:answer", {
        roomId,
        targetId: data.fromId,
        answer,
      });
      
      console.log("Answer sent to:", data.fromId);
    });
    // Received existing participants when joining
    socket.on("call:participants", async (data: { participants: Array<{ userId: string; userName: string; socketId: string }> }) => {
      console.log("Received existing participants:", data.participants);
      
      // Add all existing participants and create peer connections
      for (const participant of data.participants) {
        setParticipants((prev) => {
          const updated = new Map(prev);
          updated.set(participant.socketId, {
            id: participant.userId,
            name: participant.userName,
            isVideoEnabled: true,
            isAudioEnabled: true,
            isScreenSharing: false,
          });
          return updated;
        });
        
        // Create offer for existing participant
        if (localStreamRef.current) {
          const pc = createPeerConnection(participant.socketId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          socket.emit("call:offer", {
            roomId,
            targetId: participant.socketId,
            offer,
          });
        }
      }
    });
    // Received answer
    socket.on("call:answer", async (data: { fromId: string; answer: RTCSessionDescriptionInit }) => {
      console.log("Received answer from:", data.fromId);
      
      const pc = peerConnectionsRef.current.get(data.fromId);
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        console.log("Remote description set for:", data.fromId);
      } else {
        console.error("No peer connection found for:", data.fromId);
      }
    });

    // Received ICE candidate
    socket.on("call:ice-candidate", async (data: { fromId: string; candidate: RTCIceCandidateInit }) => {
      console.log("Received ICE candidate from:", data.fromId);
      
      const pc = peerConnectionsRef.current.get(data.fromId);
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
          console.log("ICE candidate added for:", data.fromId);
        } catch (error) {
          console.error("Error adding ICE candidate:", error);
        }
      } else {
        console.error("No peer connection found for ICE candidate from:", data.fromId);
      }
    });

    // User left call
    socket.on("call:user-left", (data: { userId: string; userName: string; socketId: string }) => {
      toast.info(`${data.userName} left the call`);
      
      const pc = peerConnectionsRef.current.get(data.socketId);
      if (pc) {
        pc.close();
        peerConnectionsRef.current.delete(data.socketId);
      }

      setParticipants((prev) => {
        const updated = new Map(prev);
        updated.delete(data.socketId);
        return updated;
      });
    });

    // Screen share updates
    socket.on("call:screen-share-started", (data: { userId: string; userName: string }) => {
      if (data.userId !== userId) {
        toast.info(`${data.userName} started screen sharing`);
      }
    });

    socket.on("call:screen-share-stopped", (data: { userId: string }) => {
      // Handle screen share stop
    });

    return () => {
      socket.off("call:user-joined");
      socket.off("call:participants");
      socket.off("call:offer");
      socket.off("call:answer");
      socket.off("call:ice-candidate");
      socket.off("call:user-left");
      socket.off("call:screen-share-started");
      socket.off("call:screen-share-stopped");
    };
  }, [socket, isConnected, userId, userName, roomId, isInCall]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log("Component unmounting, cleaning up...");
      
      if (isInCall) {
        leaveCall();
      } else {
        // Even if not in call, stop any lingering streams
        stopAllTracks();
      }
    };
  }, [isInCall]);

  return (
    <div className={cn(
      "relative w-full h-full bg-black rounded-lg overflow-hidden",
      isFullscreen && "fixed inset-0 z-50 rounded-none"
    )}>
      {/* Main Video Area */}
      <div className="relative w-full h-full">
        {!isInCall ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-4">
              <div className="mx-auto w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <Video className="h-10 w-10 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Start Video Call</h3>
                <p className="text-sm text-gray-400 mb-2">
                  Connect with others in this room via video
                </p>
                <p className="text-xs text-gray-500 mb-4">
                  Make sure your camera/microphone is not being used by another app
                </p>
                <Button onClick={joinCall} size="lg">
                  <Phone className="h-4 w-4 mr-2" />
                  Join Call
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Local Video */}
            <div className="relative w-full h-full">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              
              <div className="absolute top-4 left-4">
                <Badge className="bg-black/50 text-white border-white/20">
                  You {isScreenSharing && "(Sharing Screen)"}
                </Badge>
              </div>
            </div>

            {/* Participants Grid - Picture in Picture style */}
            {participants.size > 0 && (
              <div className="absolute top-4 right-4 space-y-2 max-h-[calc(100%-120px)] overflow-y-auto">
                {Array.from(participants.values()).map((participant) => (
                  <ParticipantVideo
                    key={participant.id}
                    participant={participant}
                  />
                ))}
              </div>
            )}

            {/* Controls */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <div className="flex items-center justify-center gap-3">
                <Button
                  onClick={toggleVideo}
                  variant={isVideoEnabled ? "secondary" : "destructive"}
                  size="icon"
                  className="h-12 w-12 rounded-full"
                >
                  {isVideoEnabled ? (
                    <Video className="h-5 w-5" />
                  ) : (
                    <VideoOff className="h-5 w-5" />
                  )}
                </Button>

                <Button
                  onClick={toggleAudio}
                  variant={isAudioEnabled ? "secondary" : "destructive"}
                  size="icon"
                  className="h-12 w-12 rounded-full"
                >
                  {isAudioEnabled ? (
                    <Mic className="h-5 w-5" />
                  ) : (
                    <MicOff className="h-5 w-5" />
                  )}
                </Button>

                <Button
                  onClick={isScreenSharing ? stopScreenShare : startScreenShare}
                  variant={isScreenSharing ? "default" : "secondary"}
                  size="icon"
                  className="h-12 w-12 rounded-full"
                >
                  {isScreenSharing ? (
                    <MonitorOff className="h-5 w-5" />
                  ) : (
                    <Monitor className="h-5 w-5" />
                  )}
                </Button>

                <Button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  variant="secondary"
                  size="icon"
                  className="h-12 w-12 rounded-full"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-5 w-5" />
                  ) : (
                    <Maximize2 className="h-5 w-5" />
                  )}
                </Button>

                <Button
                  onClick={leaveCall}
                  variant="destructive"
                  size="icon"
                  className="h-12 w-12 rounded-full"
                >
                  <PhoneOff className="h-5 w-5" />
                </Button>
              </div>

              {participants.size > 0 && (
                <div className="flex items-center justify-center gap-2 mt-3 text-white text-sm">
                  <Users className="h-4 w-4" />
                  <span>{participants.size + 1} in call</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Participant video component
function ParticipantVideo({ participant }: { participant: Participant }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && participant.stream) {
      videoRef.current.srcObject = participant.stream;
    }
  }, [participant.stream]);

  return (
    <div className="relative w-48 h-36 bg-gray-900 rounded-lg overflow-hidden border-2 border-white/20 shadow-lg">
      {participant.stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-2">
              <span className="text-lg font-semibold text-white">
                {participant.name.substring(0, 2).toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      )}
      
      <div className="absolute bottom-2 left-2 right-2">
        <Badge className="bg-black/70 text-white text-xs border-white/20 w-full justify-center truncate">
          {participant.name}
        </Badge>
      </div>

      {!participant.isVideoEnabled && (
        <div className="absolute top-2 right-2">
          <VideoOff className="h-4 w-4 text-red-500" />
        </div>
      )}
      
      {!participant.isAudioEnabled && (
        <div className="absolute top-2 left-2">
          <MicOff className="h-4 w-4 text-red-500" />
        </div>
      )}
    </div>
  );
}
