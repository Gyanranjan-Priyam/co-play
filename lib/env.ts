import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";
 
export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(1),
    BETTER_AUTH_URL: z.string().url().min(1),
    AUTH_GITHUB_CLIENT_ID: z.string().min(1),
    AUTH_GITHUB_CLIENT_SECRET: z.string().min(1),
    AUTH_GOOGLE_CLIENT_ID: z.string().min(1),
    AUTH_GOOGLE_CLIENT_SECRET: z.string().min(1),
    AUTH_DISCORD_CLIENT_ID: z.string().min(1),
    AUTH_DISCORD_CLIENT_SECRET: z.string().min(1),
    ARCJET_KEY: z.string().min(1),
    
    // LiveKit
    LIVEKIT_API_KEY: z.string().min(1),
    LIVEKIT_API_SECRET: z.string().min(1),
    LIVEKIT_URL: z.string().url().min(1),
    // Redis
    REDIS_URL: z.string().min(1),
    // YouTube API
    YOUTUBE_API_KEY: z.string().min(1),
    // Spotify API
    SPOTIFY_CLIENT_ID: z.string().min(1),
    SPOTIFY_CLIENT_SECRET: z.string().min(1),
    SPOTIFY_REDIRECT_URI: z.string().url().optional(),
  },

  client: {
    
  },

  // For Next.js >= 13.4.4, you only need to destructure client variables:
    experimental__runtimeEnv: {
    
  }
});