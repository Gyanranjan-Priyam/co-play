"use client";

import { Clock, Youtube, Music as MusicIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

interface RecentItem {
  id: string;
  title: string;
  type: "youtube" | "spotify";
  thumbnail?: string;
  playedAt: Date;
  roomName: string;
}

interface RecentlyPlayedProps {
  items: RecentItem[];
  isLoading?: boolean;
}

export function RecentlyPlayed({ items, isLoading }: RecentlyPlayedProps) {
  if (isLoading) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-4">Recently Played</h2>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="py-3">
                <Skeleton className="h-16 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-4">Recently Played</h2>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Clock className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No recent activity</p>
            <p className="text-sm text-muted-foreground">
              Your recently played media will appear here
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-2xl font-bold mb-4">Recently Played</h2>
      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.id} className="hover:bg-muted/50 transition-colors cursor-pointer">
            <CardContent className="py-3">
              <div className="flex items-center gap-4">
                {/* Thumbnail */}
                {item.thumbnail ? (
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="h-16 w-24 object-cover rounded"
                  />
                ) : (
                  <div className="h-16 w-24 bg-muted rounded flex items-center justify-center">
                    {item.type === "youtube" ? (
                      <Youtube className="h-8 w-8 text-muted-foreground" />
                    ) : (
                      <MusicIcon className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{item.title}</p>
                  <p className="text-sm text-muted-foreground truncate">
                    in {item.roomName}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatRelativeTime(item.playedAt)}
                  </p>
                </div>

                {/* Type badge */}
                <Badge variant="secondary" className="capitalize">
                  {item.type}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return date.toLocaleDateString();
}
