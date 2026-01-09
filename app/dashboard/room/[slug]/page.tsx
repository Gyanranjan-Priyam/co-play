
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import RoomContent from "./_components/RoomContent";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect(`/login?callbackUrl=/dashboard/room/${slug}`);
  }

  const room = await prisma.room.findUnique({
    where: { slug },
    include: {
        host: true,
        members: {
          include: {
            user: true,
          },
        },
        invites: {
          where: {
            receiverId: session.user.id,
            status: "PENDING",
          },
        },
    }
  });

  if (!room) {
    notFound();
  }
  
  // Check if user can access the room
  const isHost = room.hostId === session.user.id;
  const isMember = room.members.some((m) => m.userId === session.user.id);
  const hasInvite = room.invites.length > 0;
  
  if (room.privacy === "INVITE_ONLY" && !isHost && !isMember && !hasInvite) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-2xl font-bold text-red-500 mb-4">Cannot Join Room</h1>
        <p className="text-muted-foreground">You need an invitation to join this room.</p>
      </div>
    );
  }

  return (
    <RoomContent 
      roomId={room.id}
      roomName={room.name}
      roomSlug={room.slug}
      inviteCode={room.inviteCode}
      roomType={room.type}
      hostName={room.host.name || "Unknown"}
      userId={session.user.id}
      userName={session.user.name || "Unknown"}
      userImage={session.user.image || undefined}
    />
  );
}
