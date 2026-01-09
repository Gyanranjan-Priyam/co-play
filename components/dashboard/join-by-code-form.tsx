"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Key, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { joinRoomByCode } from "@/app/actions/rooms";

export function JoinByCodeForm() {
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (code.length !== 6) {
      toast.error("Please enter a 6-digit code");
      return;
    }

    setIsLoading(true);
    try {
      const result = await joinRoomByCode(code);
      toast.success("Joined room successfully!");
      router.push(`/dashboard/room/${result.slug}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to join room");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCode(value);
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          Join with Invite Code
        </CardTitle>
        <CardDescription>
          Enter a 6-digit code to join a room
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Input
              type="text"
              inputMode="numeric"
              placeholder="000000"
              value={code}
              onChange={handleInputChange}
              maxLength={6}
              className="text-center font-mono text-2xl tracking-widest"
              disabled={isLoading}
            />
            <p className="text-xs text-muted-foreground text-center">
              {code.length}/6 digits
            </p>
          </div>
          <Button 
            type="submit" 
            className="w-full" 
            disabled={code.length !== 6 || isLoading}
          >
            {isLoading ? "Joining..." : "Join Room"}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
