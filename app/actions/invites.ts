"use server";

import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

export async function createInvite(roomId: string, receiverEmail: string) {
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

  // Only host and moderators can invite
  const member = await prisma.roomMember.findFirst({
    where: {
      roomId,
      userId: session.user.id,
      role: {
        in: ["HOST", "MODERATOR"],
      },
    },
  });

  if (!member) {
    throw new Error("You don't have permission to invite users");
  }

  const receiver = await prisma.user.findUnique({
    where: { email: receiverEmail },
  });

  if (!receiver) {
    throw new Error("User not found");
  }

  // Check if invite already exists
  const existingInvite = await prisma.invite.findUnique({
    where: {
      roomId_receiverId: {
        roomId,
        receiverId: receiver.id,
      },
    },
  });

  if (existingInvite) {
    throw new Error("Invite already exists");
  }

  // Create invite that expires in 7 days
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  const invite = await prisma.invite.create({
    data: {
      roomId,
      senderId: session.user.id,
      receiverId: receiver.id,
      status: "PENDING",
      expiresAt,
    },
    include: {
      room: true,
      sender: true,
    },
  });

  revalidatePath("/dashboard");

  return {
    id: invite.id,
    roomId: invite.roomId,
    roomName: invite.room.name,
    senderId: invite.senderId,
    senderName: invite.sender.name || "Unknown",
    receiverId: invite.receiverId,
    status: invite.status,
    expiresAt: invite.expiresAt,
  };
}

export async function getInvites() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const invites = await prisma.invite.findMany({
    where: {
      receiverId: session.user.id,
      status: "PENDING",
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      room: true,
      sender: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return invites.map((invite) => ({
    id: invite.id,
    roomId: invite.roomId,
    roomName: invite.room.name,
    roomType: invite.room.type as "WATCH_PARTY" | "MUSIC" | "SCREEN_SHARE",
    senderId: invite.senderId,
    senderName: invite.sender.name || "Unknown",
    senderImage: invite.sender.image || undefined,
    receiverId: invite.receiverId,
    status: invite.status as "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED",
    expiresAt: invite.expiresAt,
    createdAt: invite.createdAt,
  }));
}

export async function respondToInvite(inviteId: string, accept: boolean) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const invite = await prisma.invite.findUnique({
    where: { id: inviteId },
    include: {
      room: true,
    },
  });

  if (!invite) {
    throw new Error("Invite not found");
  }

  if (invite.receiverId !== session.user.id) {
    throw new Error("This invite is not for you");
  }

  if (invite.expiresAt < new Date()) {
    await prisma.invite.update({
      where: { id: inviteId },
      data: { status: "EXPIRED" },
    });
    throw new Error("This invite has expired");
  }

  if (accept) {
    // Accept invite and join room
    await prisma.$transaction([
      prisma.invite.update({
        where: { id: inviteId },
        data: { status: "ACCEPTED" },
      }),
      prisma.roomMember.upsert({
        where: {
          roomId_userId: {
            roomId: invite.roomId,
            userId: session.user.id,
          },
        },
        create: {
          roomId: invite.roomId,
          userId: session.user.id,
          role: "MEMBER",
          isOnline: true,
        },
        update: {
          isOnline: true,
        },
      }),
    ]);
  } else {
    // Decline invite
    await prisma.invite.update({
      where: { id: inviteId },
      data: { status: "DECLINED" },
    });
  }

  revalidatePath("/dashboard");

  return { success: true };
}

export async function deleteInvite(inviteId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const invite = await prisma.invite.findUnique({
    where: { id: inviteId },
  });

  if (!invite) {
    throw new Error("Invite not found");
  }

  // Only sender or receiver can delete
  if (invite.senderId !== session.user.id && invite.receiverId !== session.user.id) {
    throw new Error("You don't have permission to delete this invite");
  }

  await prisma.invite.delete({
    where: { id: inviteId },
  });

  revalidatePath("/dashboard");

  return { success: true };
}
