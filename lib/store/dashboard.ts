import { create } from "zustand";
import { devtools } from "zustand/middleware";

// Room types
export type RoomType = "WATCH_PARTY" | "MUSIC" | "SCREEN_SHARE";
export type RoomPrivacy = "PUBLIC" | "PRIVATE" | "INVITE_ONLY";
export type RoomStatus = "ACTIVE" | "PAUSED" | "ENDED";
export type MediaSource = "YOUTUBE" | "SPOTIFY" | "SCREEN" | "NONE";

export interface RoomMember {
  id: string;
  userId: string;
  userName: string;
  userImage?: string;
  role: "HOST" | "MODERATOR" | "MEMBER";
  isOnline: boolean;
  joinedAt: Date;
}

export interface MediaState {
  source: MediaSource;
  mediaId?: string;
  mediaUrl?: string;
  mediaTitle?: string;
  mediaThumbnail?: string;
  isPlaying: boolean;
  currentTime: number;
  duration?: number;
}

export interface Room {
  id: string;
  name: string;
  slug: string;
  type: RoomType;
  privacy: RoomPrivacy;
  status: RoomStatus;
  hostId: string;
  hostName: string;
  hostImage?: string;
  members: RoomMember[];
  memberCount: number;
  mediaState?: MediaState;
  livekitRoom?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface RoomStore {
  rooms: Room[];
  activeRoom: Room | null;
  setRooms: (rooms: Room[]) => void;
  addRoom: (room: Room) => void;
  updateRoom: (roomId: string, updates: Partial<Room>) => void;
  removeRoom: (roomId: string) => void;
  setActiveRoom: (room: Room | null) => void;
  updateRoomMembers: (roomId: string, members: RoomMember[]) => void;
  updateMediaState: (roomId: string, mediaState: MediaState) => void;
  clearRooms: () => void;
}

export const useRoomStore = create<RoomStore>()(
  devtools(
    (set) => ({
      rooms: [],
      activeRoom: null,
      setRooms: (rooms) => set({ rooms }),
      addRoom: (room) => set((state) => ({ rooms: [room, ...state.rooms] })),
      updateRoom: (roomId, updates) =>
        set((state) => ({
          rooms: state.rooms.map((room) =>
            room.id === roomId ? { ...room, ...updates } : room
          ),
          activeRoom:
            state.activeRoom?.id === roomId
              ? { ...state.activeRoom, ...updates }
              : state.activeRoom,
        })),
      removeRoom: (roomId) =>
        set((state) => ({
          rooms: state.rooms.filter((room) => room.id !== roomId),
          activeRoom:
            state.activeRoom?.id === roomId ? null : state.activeRoom,
        })),
      setActiveRoom: (room) => set({ activeRoom: room }),
      updateRoomMembers: (roomId, members) =>
        set((state) => ({
          rooms: state.rooms.map((room) =>
            room.id === roomId
              ? { ...room, members, memberCount: members.length }
              : room
          ),
          activeRoom:
            state.activeRoom?.id === roomId
              ? { ...state.activeRoom, members, memberCount: members.length }
              : state.activeRoom,
        })),
      updateMediaState: (roomId, mediaState) =>
        set((state) => ({
          rooms: state.rooms.map((room) =>
            room.id === roomId ? { ...room, mediaState } : room
          ),
          activeRoom:
            state.activeRoom?.id === roomId
              ? { ...state.activeRoom, mediaState }
              : state.activeRoom,
        })),
      clearRooms: () => set({ rooms: [], activeRoom: null }),
    }),
    { name: "room-store" }
  )
);

// Invite types
export interface Invite {
  id: string;
  roomId: string;
  roomName: string;
  roomType: RoomType;
  senderId: string;
  senderName: string;
  senderImage?: string;
  receiverId: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  expiresAt: Date;
  createdAt: Date;
}

interface InviteStore {
  invites: Invite[];
  pendingCount: number;
  setInvites: (invites: Invite[]) => void;
  addInvite: (invite: Invite) => void;
  updateInvite: (inviteId: string, status: Invite["status"]) => void;
  removeInvite: (inviteId: string) => void;
  clearInvites: () => void;
}

export const useInviteStore = create<InviteStore>()(
  devtools(
    (set) => ({
      invites: [],
      pendingCount: 0,
      setInvites: (invites) =>
        set({
          invites,
          pendingCount: invites.filter((i) => i.status === "PENDING").length,
        }),
      addInvite: (invite) =>
        set((state) => ({
          invites: [invite, ...state.invites],
          pendingCount:
            invite.status === "PENDING"
              ? state.pendingCount + 1
              : state.pendingCount,
        })),
      updateInvite: (inviteId, status) =>
        set((state) => {
          const invite = state.invites.find((i) => i.id === inviteId);
          const wasPending = invite?.status === "PENDING";
          const isPending = status === "PENDING";

          return {
            invites: state.invites.map((i) =>
              i.id === inviteId ? { ...i, status } : i
            ),
            pendingCount:
              wasPending && !isPending
                ? state.pendingCount - 1
                : !wasPending && isPending
                ? state.pendingCount + 1
                : state.pendingCount,
          };
        }),
      removeInvite: (inviteId) =>
        set((state) => {
          const invite = state.invites.find((i) => i.id === inviteId);
          return {
            invites: state.invites.filter((i) => i.id !== inviteId),
            pendingCount:
              invite?.status === "PENDING"
                ? state.pendingCount - 1
                : state.pendingCount,
          };
        }),
      clearInvites: () => set({ invites: [], pendingCount: 0 }),
    }),
    { name: "invite-store" }
  )
);

// Dashboard UI store
interface DashboardStore {
  isCreateRoomModalOpen: boolean;
  createRoomType: RoomType | null;
  searchQuery: string;
  setCreateRoomModalOpen: (open: boolean, type?: RoomType) => void;
  setSearchQuery: (query: string) => void;
}

export const useDashboardStore = create<DashboardStore>()(
  devtools(
    (set) => ({
      isCreateRoomModalOpen: false,
      createRoomType: null,
      searchQuery: "",
      setCreateRoomModalOpen: (open, type) =>
        set({ isCreateRoomModalOpen: open, createRoomType: type || null }),
      setSearchQuery: (query) => set({ searchQuery: query }),
    }),
    { name: "dashboard-store" }
  )
);
