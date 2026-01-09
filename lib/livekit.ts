import { AccessToken } from "livekit-server-sdk";
import { env } from "./env";

export function createLiveKitToken(
  roomName: string,
  participantName: string,
  participantMetadata?: string
) {
  const at = new AccessToken(
    env.LIVEKIT_API_KEY,
    env.LIVEKIT_API_SECRET,
    {
      identity: participantName,
      name: participantName,
      metadata: participantMetadata,
    }
  );

  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
  });

  return at.toJwt();
}

export const livekitConfig = {
  url: env.LIVEKIT_URL,
  apiKey: env.LIVEKIT_API_KEY,
  apiSecret: env.LIVEKIT_API_SECRET,
};
