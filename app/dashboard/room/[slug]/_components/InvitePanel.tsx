"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Check, Link2, Key } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface InvitePanelProps {
  roomSlug: string;
  inviteCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InvitePanel({ roomSlug, inviteCode, open, onOpenChange }: InvitePanelProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const inviteLink = typeof window !== "undefined" 
    ? `${window.location.origin}/dashboard/room/${roomSlug}`
    : `/dashboard/room/${roomSlug}`;

  const copyToClipboard = async (text: string, type: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "link") {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
        toast.success("Invite link copied to clipboard!");
      } else {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
        toast.success("Invite code copied to clipboard!");
      }
    } catch (error) {
      toast.error("Failed to copy to clipboard");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Invite Others
          </DialogTitle>
          <DialogDescription>
            Share this link or code to invite others to join this room
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {/* Invite Link */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Link2 className="h-4 w-4" />
              Invite Link
            </label>
            <div className="flex gap-2">
              <Input
                value={inviteLink}
                readOnly
                className="font-mono text-sm"
              />
              <Button
                size="icon"
                variant="outline"
                onClick={() => copyToClipboard(inviteLink, "link")}
              >
                {copiedLink ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Invite Code */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Key className="h-4 w-4" />
              Invite Code
            </label>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-muted rounded-md">
                <Badge
                  variant="secondary"
                  className="font-mono text-lg tracking-widest px-4 py-1"
                >
                  {inviteCode}
                </Badge>
              </div>
              <Button
                size="icon"
                variant="outline"
                onClick={() => copyToClipboard(inviteCode, "code")}
              >
                {copiedCode ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Users can enter this code to join the room directly
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
