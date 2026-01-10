import { SectionCards } from "@/components/section-cards"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { ActiveRooms } from "@/components/dashboard/active-rooms"
import { Invitations } from "@/components/dashboard/invitations"
import { RecentlyPlayed } from "@/components/dashboard/recently-played"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"

export default async function Page() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user) {
    redirect("/login")
  }

  // Fetch user's rooms
  const rooms = await prisma.room.findMany({
    where: {
      OR: [
        { hostId: session.user.id },
        {
          members: {
            some: {
              userId: session.user.id,
            },
          },
        },
      ],
      status: "ACTIVE",
    },
    include: {
      host: true,
      members: {
        include: {
          user: true,
        },
      },
      mediaState: true,
      _count: {
        select: { members: true },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  })

  // Fetch user's pending invites
  const invites = await prisma.invite.findMany({
    where: {
      receiverId: session.user.id,
      status: "PENDING",
    },
    include: {
      room: {
        include: {
          host: true,
        },
      },
      sender: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  })

  // Transform data for components
  const transformedRooms = rooms.map((room) => ({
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
    memberCount: room._count.members,
    mediaState: room.mediaState
      ? {
          source: room.mediaState.source as any,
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
  }))

  const transformedInvites = invites.map((invite) => ({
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
  }))

  return (
    <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
      <SectionCards rooms={transformedRooms} invites={transformedInvites} />
      
      <div className="px-4 lg:px-6 space-y-8">
        <QuickActions />
        
        {transformedInvites.length > 0 && (
          <Invitations invites={transformedInvites} />
        )}
        
        <ActiveRooms rooms={transformedRooms} />
        
        <RecentlyPlayed items={[]} />
      </div>
    </div>
  )
}
