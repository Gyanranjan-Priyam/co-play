import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

// User store
interface User {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  username: string | null;
  bio: string | null;
  role: string | null;
}

interface UserStore {
  user: User | null;
  setUser: (user: User | null) => void;
  clearUser: () => void;
}

export const useUserStore = create<UserStore>()(
  devtools(
    persist(
      (set) => ({
        user: null,
        setUser: (user) => set({ user }),
        clearUser: () => set({ user: null }),
      }),
      {
        name: "user-storage",
      }
    )
  )
);

// Stream store for LiveKit streaming
interface Stream {
  roomName: string;
  participantName: string;
  token: string | null;
  isConnected: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
}

interface StreamStore extends Stream {
  setRoom: (roomName: string, participantName: string, token: string) => void;
  setConnected: (isConnected: boolean) => void;
  toggleMute: () => void;
  toggleCamera: () => void;
  reset: () => void;
}

export const useStreamStore = create<StreamStore>()(
  devtools((set) => ({
    roomName: "",
    participantName: "",
    token: null,
    isConnected: false,
    isMuted: false,
    isCameraOff: false,
    setRoom: (roomName, participantName, token) =>
      set({ roomName, participantName, token }),
    setConnected: (isConnected) => set({ isConnected }),
    toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
    toggleCamera: () => set((state) => ({ isCameraOff: !state.isCameraOff })),
    reset: () =>
      set({
        roomName: "",
        participantName: "",
        token: null,
        isConnected: false,
        isMuted: false,
        isCameraOff: false,
      }),
  }))
);

// Media player store
interface MediaItem {
  id: string;
  type: "youtube" | "spotify";
  title: string;
  thumbnail?: string;
  url?: string;
}

interface MediaStore {
  currentMedia: MediaItem | null;
  playlist: MediaItem[];
  isPlaying: boolean;
  volume: number;
  setCurrentMedia: (media: MediaItem | null) => void;
  addToPlaylist: (media: MediaItem) => void;
  removeFromPlaylist: (id: string) => void;
  clearPlaylist: () => void;
  setPlaying: (isPlaying: boolean) => void;
  setVolume: (volume: number) => void;
}

export const useMediaStore = create<MediaStore>()(
  devtools(
    persist(
      (set) => ({
        currentMedia: null,
        playlist: [],
        isPlaying: false,
        volume: 100,
        setCurrentMedia: (media) => set({ currentMedia: media }),
        addToPlaylist: (media) =>
          set((state) => ({ playlist: [...state.playlist, media] })),
        removeFromPlaylist: (id) =>
          set((state) => ({
            playlist: state.playlist.filter((item) => item.id !== id),
          })),
        clearPlaylist: () => set({ playlist: [] }),
        setPlaying: (isPlaying) => set({ isPlaying }),
        setVolume: (volume) => set({ volume }),
      }),
      {
        name: "media-storage",
      }
    )
  )
);

// UI store for global UI state
interface UIStore {
  isSidebarOpen: boolean;
  theme: "light" | "dark" | "system";
  toggleSidebar: () => void;
  setTheme: (theme: "light" | "dark" | "system") => void;
}

export const useUIStore = create<UIStore>()(
  devtools(
    persist(
      (set) => ({
        isSidebarOpen: true,
        theme: "system",
        toggleSidebar: () =>
          set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
        setTheme: (theme) => set({ theme }),
      }),
      {
        name: "ui-storage",
      }
    )
  )
);

// Notifications store for real-time notifications
interface Notification {
  id: string;
  type: "info" | "success" | "warning" | "error";
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
}

interface NotificationsStore {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, "id" | "timestamp" | "read">) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

export const useNotificationsStore = create<NotificationsStore>()(
  devtools(
    persist(
      (set) => ({
        notifications: [],
        unreadCount: 0,
        addNotification: (notification) =>
          set((state) => {
            const newNotification: Notification = {
              ...notification,
              id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              timestamp: new Date(),
              read: false,
            };
            return {
              notifications: [newNotification, ...state.notifications],
              unreadCount: state.unreadCount + 1,
            };
          }),
        markAsRead: (id) =>
          set((state) => ({
            notifications: state.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
            unreadCount: Math.max(0, state.unreadCount - 1),
          })),
        markAllAsRead: () =>
          set((state) => ({
            notifications: state.notifications.map((n) => ({ ...n, read: true })),
            unreadCount: 0,
          })),
        removeNotification: (id) =>
          set((state) => {
            const notification = state.notifications.find((n) => n.id === id);
            return {
              notifications: state.notifications.filter((n) => n.id !== id),
              unreadCount: notification && !notification.read
                ? Math.max(0, state.unreadCount - 1)
                : state.unreadCount,
            };
          }),
        clearAll: () =>
          set({
            notifications: [],
            unreadCount: 0,
          }),
      }),
      {
        name: "notifications-storage",
      }
    )
  )
);

// Online users store (real-time via Socket.IO)
interface OnlineUsersStore {
  onlineUsers: string[];
  setOnlineUsers: (users: string[]) => void;
  addOnlineUser: (userId: string) => void;
  removeOnlineUser: (userId: string) => void;
}

export const useOnlineUsersStore = create<OnlineUsersStore>()(
  devtools((set) => ({
    onlineUsers: [],
    setOnlineUsers: (users) => set({ onlineUsers: users }),
    addOnlineUser: (userId) =>
      set((state) => ({
        onlineUsers: [...new Set([...state.onlineUsers, userId])],
      })),
    removeOnlineUser: (userId) =>
      set((state) => ({
        onlineUsers: state.onlineUsers.filter((id) => id !== userId),
      })),
  }))
);
