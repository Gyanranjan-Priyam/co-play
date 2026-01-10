"use client";


import { authClient } from "@/lib/auth-client";
import { Loader } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FaDiscord, FaGithub, FaGoogle } from "react-icons/fa";
import { toast } from "sonner";
import Image from "next/image";

export function LoginForm() {
  const [githubPending, startGithubTransition] = useTransition();
  const [googlePending, startGoogleTransition] = useTransition();
  const [discordPending, startDiscordTransition] = useTransition();

  async function signInWithGithub() {
    startGithubTransition(async () => {
      const callbackURL = typeof window !== 'undefined' 
        ? `${window.location.origin}/auth/callback`
        : '/auth/callback';
      
      await authClient.signIn.social({
        provider: "github",
        callbackURL,
        fetchOptions: {
          onSuccess: () => {
            toast.success("Redirecting for signed in with Github!");
          },
          onError: () => {
            toast.error("Internal Server Error");
          },
        },
      });
    });
  }
  async function signInWithGoogle() {
    startGoogleTransition(async () => {
      const callbackURL = typeof window !== 'undefined' 
        ? `${window.location.origin}/auth/callback`
        : '/auth/callback';
      
      await authClient.signIn.social({
        provider: "google",
        callbackURL,
        fetchOptions: {
          onSuccess: () => {
            toast.success("Redirecting for signed in with Google!");
          },
          onError: () => {
            toast.error("Internal Server Error");
          },
        },
      });
    });
  }
  async function signInWithDiscord() {
    startDiscordTransition(async () => {
      const callbackURL = typeof window !== 'undefined' 
        ? `${window.location.origin}/auth/callback`
        : '/auth/callback';
      
      await authClient.signIn.social({
        provider: "discord",
        callbackURL,
        fetchOptions: {
          onSuccess: () => {
            toast.success("Redirecting for signed in with Discord!");
          },
          onError: () => {
            toast.error("Internal Server Error");
          },
        },
      });
    });
  }

  return (
    <div className="w-full">
      <div className="flex flex-col items-center mb-6">
        <Image
          src="/assets/logo.png"
          alt="Logo"
          width={190}
          height={190}
          className="mb-3"
          priority
        />
      </div>
      <div className="flex flex-col gap-4">
        <Button
          disabled={githubPending}
          onClick={signInWithGithub}
          variant="outline"
          className="cursor-pointer w-full"
        >
          {githubPending ? (
            <>
              <Loader className="size-4 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <FaGithub className="size-5" />
              <span>Sign In with Github</span>
            </>
          )}
        </Button>
        <Button
          disabled={googlePending}
          onClick={signInWithGoogle}
          variant="outline"
          className="cursor-pointer w-full"
        >
          {googlePending ? (
            <>
              <Loader className="size-4 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <FaGoogle className="size-5" />
              <span>Sign In with Google</span>
            </>
          )}
        </Button>
        <Button
          disabled={discordPending}
          onClick={signInWithDiscord}
          variant="outline"
          className="cursor-pointer w-full"
        >
          {discordPending ? (
            <>
              <Loader className="size-4 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <FaDiscord className="size-5" />
              <span>Sign In with Discord</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}