"use server";

import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createLiveKitToken } from "@/lib/livekit";

// Generate a unique 6-digit invite code
async function generateInviteCode(): Promise<string> {
  let code: string;
  let isUnique = false;

  while (!isUnique) {
    // Generate a random 6-digit code
    code = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Check if code already exists
    const existing = await prisma.room.findUnique({
      where: { inviteCode: code },
    });
    
    if (!existing) {
      isUnique = true;
      return code;
    }
  }
  
  // This should never be reached, but TypeScript needs it
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function createRoom(data: {
  name: string;
  type: "WATCH_PARTY" | "MUSIC" | "SCREEN_SHARE";
  privacy: "PUBLIC" | "PRIVATE" | "INVITE_ONLY";
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  // Generate unique slug
  const baseSlug = data.name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  
  let slug = baseSlug;
  let counter = 1;

  while (await prisma.room.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  // Create LiveKit room name
  const livekitRoom = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Generate unique invite code
  const inviteCode = await generateInviteCode();

  const room = await prisma.room.create({
    data: {
      name: data.name,
      slug,
      inviteCode,
      type: data.type,
      privacy: data.privacy,
      status: "ACTIVE",
      hostId: session.user.id,
      livekitRoom,
      members: {
        create: {
          userId: session.user.id,
          role: "HOST",
          isOnline: true,
        },
      },
      mediaState: {
        create: {
          source: "NONE",
          isPlaying: false,
          currentTime: 0,
        },
      },
    },
    include: {
      host: true,
      members: {
        include: {
          user: true,
        },
      },
      mediaState: true,
    },
  });

  return {
    id: room.id,
    name: room.name,
    slug: room.slug,
    inviteCode: room.inviteCode,
    type: room.type,
    privacy: room.privacy,
    status: room.status,
    hostId: room.hostId,
    hostName: room.host.name || "Unknown",
    hostImage: room.host.image || undefined,
    livekitRoom: room.livekitRoom,
    createdAt: room.createdAt,
  };
}

export async function getRooms() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const rooms = await prisma.room.findMany({
    where: {
      status: {
        in: ["ACTIVE", "PAUSED"],
      },
      OR: [
        { hostId: session.user.id },
        {
          members: {
            some: {
              userId: session.user.id,
            },
          },
        },
        { privacy: "PUBLIC" },
      ],
    },
    include: {
      host: true,
      members: {
        include: {
          user: true,
        },
        orderBy: {
          joinedAt: "asc",
        },
      },
      mediaState: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
    take: 20,
  });

  return rooms.map((room) => ({
    id: room.id,
    name: room.name,
    slug: room.slug,
    type: room.type as "WATCH_PARTY" | "MUSIC" | "SCREEN_SHARE",
    privacy: room.privacy as "PUBLIC" | "PRIVATE" | "INVITE_ONLY",
    status: room.status as "ACTIVE" | "PAUSED" | "ENDED",
    hostId: room.hostId,
    hostName: room.host.name || "Unknown",
    hostImage: room.host.image || undefined,
    members: room.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      userName: m.user.name || "Unknown",
      userImage: m.user.image || undefined,
      role: m.role as "HOST" | "MODERATOR" | "MEMBER",
      isOnline: m.isOnline,
      joinedAt: m.joinedAt,
    })),
    memberCount: room.members.length,
    mediaState: room.mediaState
      ? {
          source: room.mediaState.source as "YOUTUBE" | "SPOTIFY" | "SCREEN" | "NONE",
          mediaId: room.mediaState.mediaId || undefined,
          mediaUrl: room.mediaState.mediaUrl || undefined,
          mediaTitle: room.mediaState.mediaTitle || undefined,
          mediaThumbnail: room.mediaState.mediaThumbnail || undefined,
          isPlaying: room.mediaState.isPlaying,
          currentTime: room.mediaState.currentTime,
          duration: room.mediaState.duration || undefined,
        }
      : undefined,
    livekitRoom: room.livekitRoom || undefined,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  }));
}

export async function joinRoom(roomId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      members: true,
      invites: {
        where: {
          receiverId: session.user.id,
          status: "PENDING",
        },
      },
    },
  });

  if (!room) {
    throw new Error("Room not found");
  }

  // Check if user can join
  if (room.privacy === "INVITE_ONLY") {
    const hasInvite = room.invites.length > 0;
    if (!hasInvite && room.hostId !== session.user.id) {
      throw new Error("You need an invitation to join this room");
    }
  }

  // Check if already a member
  const existingMember = room.members.find((m) => m.userId === session.user.id);
  
  if (!existingMember) {
    await prisma.roomMember.create({
      data: {
        roomId: room.id,
        userId: session.user.id,
        role: "MEMBER",
        isOnline: true,
      },
    });
  } else {
    await prisma.roomMember.update({
      where: { id: existingMember.id },
      data: { isOnline: true },
    });
  }

  // Accept any pending invite
  if (room.invites.length > 0) {
    await prisma.invite.updateMany({
      where: {
        roomId: room.id,
        receiverId: session.user.id,
        status: "PENDING",
      },
      data: {
        status: "ACCEPTED",
      },
    });
  }

  return { success: true };
}

export async function leaveRoom(roomId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const member = await prisma.roomMember.findFirst({
    where: {
      roomId,
      userId: session.user.id,
    },
  });

  if (member) {
    await prisma.roomMember.update({
      where: { id: member.id },
      data: { isOnline: false },
    });
  }

  return { success: true };
}

export async function deleteRoom(roomId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const room = await prisma.room.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new Error("Room not found");
  }

  if (room.hostId !== session.user.id) {
    throw new Error("Only the host can delete the room");
  }

  await prisma.room.delete({
    where: { id: roomId },
  });

  return { success: true };
}

export async function updateMediaState(
  roomId: string,
  mediaState: {
    source?: "YOUTUBE" | "SPOTIFY" | "SCREEN" | "NONE";
    mediaId?: string;
    mediaUrl?: string;
    mediaTitle?: string;
    mediaThumbnail?: string;
    isPlaying?: boolean;
    currentTime?: number;
    duration?: number;
  }
) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const member = await prisma.roomMember.findFirst({
    where: {
      roomId,
      userId: session.user.id,
    },
  });

  if (!member) {
    throw new Error("You must be a member of this room");
  }

  await prisma.mediaState.update({
    where: { roomId },
    data: {
      ...mediaState,
      updatedBy: session.user.id,
    },
  });

  revalidatePath(`/dashboard/room/${roomId}`);

  return { success: true };
}

export async function joinRoomByCode(inviteCode: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  // Validate code format
  if (!/^\d{6}$/.test(inviteCode)) {
    throw new Error("Invalid invite code format");
  }

  // Find room by invite code
  const room = await prisma.room.findUnique({
    where: { inviteCode },
    include: {
      host: true,
      members: {
        where: { userId: session.user.id },
      },
    },
  });

  if (!room) {
    throw new Error("Room not found with this invite code");
  }

  if (room.status !== "ACTIVE") {
    throw new Error("This room is no longer active");
  }

  // Check if user is already a member
  if (room.members.length > 0) {
    // Just update their online status
    await prisma.roomMember.update({
      where: { id: room.members[0].id },
      data: { isOnline: true },
    });
  } else {
    // Add user as a new member
    await prisma.roomMember.create({
      data: {
        roomId: room.id,
        userId: session.user.id,
        role: "MEMBER",
        isOnline: true,
      },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/room/${room.slug}`);

  return {
    id: room.id,
    slug: room.slug,
    name: room.name,
  };
}
