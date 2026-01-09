"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSocketRoom } from "@/hooks/use-socket";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send, Users, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { TypingIndicator } from "./TypingIndicator";

interface ChatBoxProps {
  roomId: string;
  userId: string;
  userName: string;
}

interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  message: string;
  timestamp: Date;
}

export function ChatBox({ roomId, userId, userName }: ChatBoxProps) {
  const { socket, isConnected } = useSocketRoom(roomId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [onlineCount, setOnlineCount] = useState(1);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | undefined>(undefined);
  const typingTimeoutsMap = useRef<Map<string, number>>(new Map());
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Socket event listeners
  useEffect(() => {
    if (!socket || !isConnected) return;

    // Register user in room
    socket.emit("user:join", { userId, userName });

    // Handle incoming messages - REAL-TIME UPDATE
    const handleMessage = (msg: ChatMessage) => {
      setMessages((prev) => {
        // Prevent duplicate messages
        if (prev.some((m) => m.id === msg.id)) {
          return prev;
        }
        return [...prev, { 
          ...msg, 
          timestamp: new Date(msg.timestamp) 
        }];
      });
    };

    // Handle typing indicator - REAL-TIME UPDATE
    const handleTyping = (data: { userId: string; userName: string }) => {
      // Don't show typing indicator for own messages
      if (data.userId === userId) return;

      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        newSet.add(data.userName);
        return newSet;
      });

      // Clear existing timeout for this user
      const existingTimeout = typingTimeoutsMap.current.get(data.userName);
      if (existingTimeout) {
        clearTimeout(existingTimeout);
      }

      // Set new timeout to remove typing indicator
      const timeout = setTimeout(() => {
        setTypingUsers((prev) => {
          const newSet = new Set(prev);
          newSet.delete(data.userName);
          return newSet;
        });
        typingTimeoutsMap.current.delete(data.userName);
      }, 3000) as unknown as number;

      typingTimeoutsMap.current.set(data.userName, timeout);
    };

    // Handle viewer count updates
    const handleViewerJoined = (data: { roomId: string; viewerCount: number }) => {
      if (data.roomId === roomId) {
        setOnlineCount(data.viewerCount);
      }
    };

    const handleViewerLeft = (data: { roomId: string; viewerCount: number }) => {
      if (data.roomId === roomId) {
        setOnlineCount(data.viewerCount);
      }
    };

    // Register all event listeners
    socket.on("chat:message", handleMessage);
    socket.on("user:typing", handleTyping);
    socket.on("stream:viewer-joined", handleViewerJoined);
    socket.on("stream:viewer-left", handleViewerLeft);

    // Cleanup on unmount
    return () => {
      socket.off("chat:message", handleMessage);
      socket.off("user:typing", handleTyping);
      socket.off("stream:viewer-joined", handleViewerJoined);
      socket.off("stream:viewer-left", handleViewerLeft);
      socket.emit("user:leave", userId);
      
      // Clear all typing timeouts
      typingTimeoutsMap.current.forEach((timeout) => clearTimeout(timeout));
      typingTimeoutsMap.current.clear();
    };
  }, [socket, isConnected, userId, userName, roomId]);

  // Handle typing detection
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    // Emit typing event when user is typing
    if (socket && isConnected && value.length > 0) {
      // Clear previous typing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Emit typing event
      socket.emit("user:typing", { roomId, userName });

      // Stop showing typing after 2 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        // Typing stopped
      }, 2000) as unknown as number;
    }
  }, [socket, isConnected, roomId, userName]);

  // Send message function
  const sendMessage = useCallback(() => {
    if (!inputValue.trim() || !socket || !isConnected) return;

    const messageText = inputValue.trim();
    
    // Emit message to server
    socket.emit("chat:send", {
      roomId,
      message: messageText,
      userName,
    });

    // Clear input immediately for better UX
    setInputValue("");
    
    // Clear typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Focus back on input
    inputRef.current?.focus();
  }, [inputValue, socket, isConnected, roomId, userName]);

  // Handle Enter key press
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }, [sendMessage]);

  // Format time
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Get initials
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Chat Header */}
      <div className="px-4 py-3 border-b border-border bg-muted/30">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm">Room Chat</h3>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                <span>{onlineCount} online</span>
              </div>
              <span>•</span>
              {isConnected ? (
                <span className="flex items-center gap-1.5 text-green-600">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  <span className="font-medium">Live</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-amber-500">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Connecting...</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center">
                <Send className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                No messages yet. Start the conversation!
              </p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isOwn = msg.userId === userId;
              const initials = getInitials(msg.userName);

              return (
                <div
                  key={msg.id}
                  className={cn("flex gap-2 items-start", isOwn && "flex-row-reverse")}
                >
                  {/* Avatar */}
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>

                  {/* Message Bubble */}
                  <div className={cn("flex flex-col gap-1 max-w-[75%]", isOwn && "items-end")}>
                    {!isOwn && (
                      <span className="text-xs font-medium text-muted-foreground px-1">
                        {msg.userName}
                      </span>
                    )}
                    <div
                      className={cn(
                        "rounded-2xl px-3 py-2 break-words",
                        isOwn
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-muted rounded-tl-sm"
                      )}
                    >
                      <p className="text-sm leading-relaxed">{msg.message}</p>
                    </div>
                    <span className="text-[10px] text-muted-foreground px-1">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}

        {/* Typing Indicator */}
        {typingUsers.size > 0 && (
          <div className="flex items-center gap-2 px-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <TypingIndicator users={Array.from(typingUsers)} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-border bg-muted/20">
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2"
        >
          <Input
            ref={inputRef}
            type="text"
            placeholder={isConnected ? "Type a message..." : "Connecting..."}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            disabled={!isConnected}
            className="flex-1 rounded-full bg-background border-border focus-visible:ring-primary"
            autoComplete="off"
            autoFocus
          />
          <Button
            type="submit"
            onClick={sendMessage}
            disabled={!inputValue.trim() || !isConnected}
            size="icon"
            className="rounded-full h-10 w-10 shrink-0 transition-all hover:scale-105"
          >
            {!isConnected ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
