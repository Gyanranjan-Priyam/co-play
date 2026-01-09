"use client";

import { Mail, Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Invite } from "@/lib/store/dashboard";
import { respondToInvite } from "@/app/actions/invites";
import { toast } from "sonner";
import { useState } from "react";

interface InvitationsProps {
  invites: Invite[];
  isLoading?: boolean;
}

export function Invitations({ invites, isLoading }: InvitationsProps) {
  if (isLoading) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-4">Invitations</h2>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Card key={i}>
              <CardContent className="py-4">
                <Skeleton className="h-12 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  const pendingInvites = invites.filter((i) => i.status === "PENDING");

  if (pendingInvites.length === 0) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-4">Invitations</h2>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No pending invitations</p>
            <p className="text-sm text-muted-foreground">
              You'll see invites here when someone invites you to a room
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-2xl font-bold mb-4">
        Invitations ({pendingInvites.length})
      </h2>
      <div className="space-y-3">
        {pendingInvites.map((invite) => (
          <InviteCard key={invite.id} invite={invite} />
        ))}
      </div>
    </section>
  );
}

function InviteCard({ invite }: { invite: Invite }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleRespond = async (accept: boolean) => {
    setIsLoading(true);
    try {
      await respondToInvite(invite.id, accept);
      toast.success(accept ? "Invitation accepted!" : "Invitation declined");
    } catch (error) {
      toast.error("Failed to respond to invitation");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRoomTypeLabel = () => {
    switch (invite.roomType) {
      case "WATCH_PARTY":
        return "Watch Party";
      case "MUSIC":
        return "Music Room";
      case "SCREEN_SHARE":
        return "Screen Share";
    }
  };

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 w-full">
            <Avatar className="h-10 w-10">
              <AvatarImage src={invite.senderImage} alt={invite.senderName} />
              <AvatarFallback>{invite.senderName[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{invite.roomName}</p>
              <p className="text-sm text-muted-foreground truncate">
                {invite.senderName} invited you to join
              </p>
              <Badge variant="outline" className="mt-1 text-xs">
                {getRoomTypeLabel()}
              </Badge>
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto justify-end">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleRespond(false)}
              disabled={isLoading}
              className="flex-1 sm:flex-none"
            >
              <X className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              onClick={() => handleRespond(true)}
              disabled={isLoading}
              className="flex-1 sm:flex-none"
            >
              <Check className="h-4 w-4 mr-1" />
              Accept
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
