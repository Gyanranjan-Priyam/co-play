"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { supabase, type Message } from "@/lib/supabase";
import { createId } from "@paralleldrive/cuid2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send, Users, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface ChatBoxProps {
  roomId: string;
  userId: string;
  userName: string;
  userImage?: string;
}

export function ChatBox({ roomId, userId, userName, userImage }: ChatBoxProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [onlineCount, setOnlineCount] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | undefined>(undefined);
  const typingTimeoutsMap = useRef<Map<string, number>>(new Map());
  const inputRef = useRef<HTMLInputElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Auto scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load initial messages
  useEffect(() => {
    const loadMessages = async () => {
      try {
        const { data, error } = await supabase
          .from('Message')
          .select('*')
          .eq('roomId', roomId)
          .order('createdAt', { ascending: true })
          .limit(100);

        if (error) throw error;

        setMessages(data || []);
      } catch (error) {
        console.error('Error loading messages:', error);
        toast.error('Failed to load messages');
      } finally {
        setIsLoading(false);
      }
    };

    loadMessages();
  }, [roomId]);

  // Set up Supabase Realtime
  useEffect(() => {
    // Create a channel for this room
    const channel = supabase.channel(`room:${roomId}`, {
      config: {
        broadcast: { self: true },
        presence: { key: userId },
      },
    });

    // Track presence (online users)
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setOnlineCount(count);
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('User joined:', key, newPresences);
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('User left:', key, leftPresences);
      });

    // Listen for new messages
    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'Message',
        filter: `roomId=eq.${roomId}`,
      },
      (payload) => {
        console.log('New message:', payload);
        const newMessage = payload.new as Message;
        
        setMessages((prev) => {
          // Avoid duplicates
          if (prev.some((m) => m.id === newMessage.id)) {
            return prev;
          }
          return [...prev, newMessage];
        });
      }
    );

    // Listen for typing indicators
    channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
      const { userName: typingUserName, userId: typingUserId } = payload;
      
      if (typingUserId === userId) return; // Ignore own typing

      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        newSet.add(typingUserName);
        return newSet;
      });

      // Clear existing timeout
      const existingTimeout = typingTimeoutsMap.current.get(typingUserName);
      if (existingTimeout) {
        clearTimeout(existingTimeout);
      }

      // Set new timeout
      const timeout = setTimeout(() => {
        setTypingUsers((prev) => {
          const newSet = new Set(prev);
          newSet.delete(typingUserName);
          return newSet;
        });
        typingTimeoutsMap.current.delete(typingUserName);
      }, 3000) as unknown as number;

      typingTimeoutsMap.current.set(typingUserName, timeout);
    });

    // Subscribe and track presence
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          userId,
          userName,
          userImage,
          online_at: new Date().toISOString(),
        });
      }
    });

    channelRef.current = channel;

    // Cleanup
    return () => {
      channel.unsubscribe();
      typingTimeoutsMap.current.forEach((timeout) => clearTimeout(timeout));
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [roomId, userId, userName, userImage]);

  // Handle typing detection
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setInputValue(value);

      // Emit typing event when user is typing
      if (value.length > 0 && channelRef.current) {
        // Clear previous typing timeout
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }

        // Broadcast typing event
        channelRef.current.send({
          type: 'broadcast',
          event: 'typing',
          payload: { userName, userId },
        });

        // Stop showing typing after 2 seconds of inactivity
        typingTimeoutRef.current = setTimeout(() => {
          // Typing stopped
        }, 2000) as unknown as number;
      }
    },
    [userName, userId]
  );

  // Send message
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const messageText = inputValue.trim();
    if (!messageText || isSending) return;

    setIsSending(true);

    try {
      const now = new Date().toISOString();
      const { error } = await supabase.from('Message').insert({
        id: createId(),
        roomId,
        userId,
        userName,
        userImage,
        message: messageText,
        createdAt: now,
        updatedAt: now,
      });

      if (error) throw error;

      setInputValue("");
      inputRef.current?.focus();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-muted/30">
        <div>
          <h3 className="font-semibold">Chat</h3>
          <p className="text-xs text-muted-foreground">
            {typingUsers.size > 0
              ? `${Array.from(typingUsers).join(", ")} ${
                  typingUsers.size === 1 ? "is" : "are"
                } typing...`
              : "Send a message"}
          </p>
        </div>
        <Badge variant="secondary" className="gap-1.5">
          <Users className="h-3.5 w-3.5" />
          {onlineCount}
        </Badge>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center text-muted-foreground">
            <div>
              <p className="text-sm">No messages yet</p>
              <p className="text-xs">Start the conversation!</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isOwnMessage = msg.userId === userId;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-3 items-start",
                    isOwnMessage && "flex-row-reverse"
                  )}
                >
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarImage src={msg.userImage} alt={msg.userName} />
                    <AvatarFallback className="text-xs">
                      {msg.userName.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div
                    className={cn(
                      "flex flex-col gap-1 max-w-[70%]",
                      isOwnMessage && "items-end"
                    )}
                  >
                    <div
                      className={cn(
                        "flex items-baseline gap-2",
                        isOwnMessage && "flex-row-reverse"
                      )}
                    >
                      <span className="text-sm font-medium">{msg.userName}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(msg.createdAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "px-4 py-2 rounded-2xl break-words",
                        isOwnMessage
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-muted rounded-tl-sm"
                      )}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="p-4 border-t bg-muted/30">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            placeholder="Type a message..."
            className="flex-1"
            disabled={isSending}
            maxLength={1000}
          />
          <Button type="submit" size="icon" disabled={!inputValue.trim() || isSending}>
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
