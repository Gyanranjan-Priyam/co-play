import { LoginForm } from "./_components/LoginForm";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background relative overflow-hidden">
       {/* Background Decorations */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[128px] pointer-events-none" />

      <Card className="w-full max-w-md border-white/5 bg-card/50 backdrop-blur-xl shadow-2xl">
        <CardHeader className="text-center space-y-2">
            <div className="mx-auto h-12 w-12 rounded-xl bg-gradient-to-tr from-primary to-purple-400 mb-2 shadow-lg shadow-primary/20" />
            <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
            <CardDescription>Sign in to continue to Co-Play</CardDescription>
        </CardHeader>
        <CardContent>
           <LoginForm />
        </CardContent>
      </Card>
    </div>
  );
}