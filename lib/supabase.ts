import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Types for Supabase tables
export interface Message {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  userImage?: string;
  message: string;
  createdAt: string;
  updatedAt: string;
}

export interface TypingIndicator {
  roomId: string;
  userId: string;
  userName: string;
  timestamp: string;
}
