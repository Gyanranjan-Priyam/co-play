import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react"
import { Users, Video, Mail, Clock } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface SectionCardsProps {
  rooms?: any[]
  invites?: any[]
}

export function SectionCards({ rooms = [], invites = [] }: SectionCardsProps) {
  const activeRooms = rooms.filter(r => r.status === "ACTIVE").length
  const totalMembers = rooms.reduce((acc, r) => acc + r.memberCount, 0)
  const pendingInvites = invites.filter(i => i.status === "PENDING").length
  
  // Calculate trend (for demo purposes)
  const roomTrend = activeRooms > 0 ? "+12.5%" : "0%"
  const memberTrend = totalMembers > 0 ? "+8.2%" : "0%"
  
  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Active Rooms</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl flex items-center gap-2">
            <Video className="h-6 w-6" />
            {activeRooms}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              {activeRooms > 0 ? <IconTrendingUp /> : <IconTrendingDown />}
              {roomTrend}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {activeRooms > 0 ? "Rooms are live now" : "No active rooms"}
          </div>
          <div className="text-muted-foreground">
            Create a room to get started
          </div>
        </CardFooter>
      </Card>
      
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Members</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl flex items-center gap-2">
            <Users className="h-6 w-6" />
            {totalMembers}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              {totalMembers > 0 ? <IconTrendingUp /> : <IconTrendingDown />}
              {memberTrend}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Across all active rooms
          </div>
          <div className="text-muted-foreground">
            {totalMembers > 0 ? "Great engagement!" : "Invite friends to join"}
          </div>
        </CardFooter>
      </Card>
      
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pending Invites</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl flex items-center gap-2">
            <Mail className="h-6 w-6" />
            {pendingInvites}
          </CardTitle>
          <CardAction>
            <Badge variant={pendingInvites > 0 ? "default" : "outline"}>
              {pendingInvites > 0 ? "New" : "None"}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {pendingInvites > 0 ? "Waiting for your response" : "No pending invites"}
          </div>
          <div className="text-muted-foreground">
            {pendingInvites > 0 ? "Check your invitations" : "All caught up"}
          </div>
        </CardFooter>
      </Card>
      
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Watch Time</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl flex items-center gap-2">
            <Clock className="h-6 w-6" />
            2.5h
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              +15%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Total time this week
          </div>
          <div className="text-muted-foreground">
            Keep watching together!
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
