"use client";

import { useState } from "react";
import { X, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboardStore } from "@/lib/store/dashboard";
import { createRoom } from "@/app/actions/rooms";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function CreateRoomModal() {
  const router = useRouter();
  const { isCreateRoomModalOpen, createRoomType, setCreateRoomModalOpen } =
    useDashboardStore();

  const [roomName, setRoomName] = useState("");
  const [privacy, setPrivacy] = useState<"PUBLIC" | "PRIVATE" | "INVITE_ONLY">(
    "PRIVATE"
  );
  const [isLoading, setIsLoading] = useState(false);

  const handleClose = () => {
    setCreateRoomModalOpen(false);
    setRoomName("");
    setPrivacy("PRIVATE");
  };

  const handleCreate = async () => {
    if (!roomName.trim() || !createRoomType) return;

    setIsLoading(true);
    try {
      const room = await createRoom({
        name: roomName.trim(),
        type: createRoomType,
        privacy,
      });

      toast.success("Room created successfully!");
      handleClose();
      router.push(`/dashboard/room/${room.slug}`);
    } catch (error) {
      toast.error("Failed to create room");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRoomTypeLabel = () => {
    switch (createRoomType) {
      case "WATCH_PARTY":
        return "Watch Party";
      case "MUSIC":
        return "Music Room";
      case "SCREEN_SHARE":
        return "Screen Share";
      default:
        return "Room";
    }
  };

  return (
    <Dialog open={isCreateRoomModalOpen} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create {getRoomTypeLabel()}</DialogTitle>
          <DialogDescription>
            Set up your room and invite friends to join
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="room-name">Room Name</Label>
            <Input
              id="room-name"
              placeholder={`My ${getRoomTypeLabel()}`}
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isLoading) {
                  handleCreate();
                }
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="privacy">Privacy</Label>
            <Select
              value={privacy}
              onValueChange={(value: any) => setPrivacy(value)}
            >
              <SelectTrigger id="privacy">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PUBLIC">Public - Anyone can join</SelectItem>
                <SelectItem value="PRIVATE">
                  Private - Link required to join
                </SelectItem>
                <SelectItem value="INVITE_ONLY">
                  Invite Only - Must be invited
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={isLoading || !roomName.trim()}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Room
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
