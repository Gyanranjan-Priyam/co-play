import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // If user is logged in, redirect to dashboard
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[128px] pointer-events-none" />

      <main className="flex flex-col items-center justify-center gap-8 text-center px-8 relative z-10">
        <div className="space-y-4">
          <div className="h-20 w-20 mx-auto rounded-3xl bg-gradient-to-tr from-primary to-purple-400 mb-8 shadow-2xl shadow-primary/20" />
          <h1 className="text-6xl font-bold tracking-tight bg-gradient-to-b from-white to-white/70 bg-clip-text text-transparent">
            Co-Play
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl text-balance">
            Watch videos together, listen to music with friends, and share your screen in real-time.
          </p>
        </div>

        <div className="flex gap-4">
          <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25">
            <Link href="/login">
              Get Started
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-white/10 text-foreground hover:bg-white/5 bg-white/5 backdrop-blur-sm">
            <Link href="/login">
              Sign In
            </Link>
          </Button>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          <div className="bg-card/50 border border-white/5 backdrop-blur-sm rounded-2xl p-6 text-card-foreground hover:bg-card/80 transition-colors">
            <h3 className="font-bold text-lg mb-2">Watch Parties</h3>
            <p className="text-muted-foreground text-sm">
              Stream YouTube videos together with synchronized playback
            </p>
          </div>
          <div className="bg-card/50 border border-white/5 backdrop-blur-sm rounded-2xl p-6 text-card-foreground hover:bg-card/80 transition-colors">
            <h3 className="font-bold text-lg mb-2">Music Rooms</h3>
            <p className="text-white/80 text-sm">
              Listen to Spotify with friends in perfect sync
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 text-white">
            <h3 className="font-bold text-lg mb-2">Screen Share</h3>
            <p className="text-white/80 text-sm">
              Share your screen and collaborate in real-time
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

