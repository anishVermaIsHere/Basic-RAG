import { useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { Button, Card, Input } from "./ui";
import AIAssistantAvatar from "@/components/common/AIAsstAvatar";
import { toast } from "sonner";
import { authLogin, authGoogleLogin } from "@/services/apis/api";
import AppConfig from "@/config/config";

// Add this small icon component above Login (or move it to your common components)
function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.77.9 7.35 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export default function Login() {
  const [formValues, setFormValues] = useState({
    email: AppConfig.test.email,
    password: AppConfig.test.password,
  });
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const onFormInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFormValues({
      ...formValues,
      [e.target.name]: e.target.value,
    });
  };

  async function go(e: any) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authLogin(formValues);
      const isSuccess = res?.data?.success;
      if (isSuccess) {
        nav("/chat");
      }
      if (!isSuccess) {
        toast.error(res?.data?.detail || "Login failed");
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,rgba(124,58,237,.18),transparent_42%)] p-4">
      <Card className="w-full max-w-md p-7 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto grid size-18 place-items-center rounded-full bg-purple-100 animate-pulse text-white">
            <AIAssistantAvatar className="size-16" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to your {AppConfig.appName} RAG workspace
          </p>
        </div>
        <form onSubmit={go} className="mt-7 space-y-4">
          <label className="block text-sm font-medium">
            Email
            <Input
              className="mt-2"
              type="email"
              name="email"
              value={formValues.email}
              onChange={onFormInputChange}
              required
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <Input
              className="mt-2"
              type="password"
              name="password"
              value={formValues.password}
              onChange={onFormInputChange}
              required
            />
          </label>
          <Button className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          or
          <div className="h-px flex-1 bg-border" />
        </div>

        <GoogleLogin
          onSuccess={async (cred) => {
            try {
              const res = await authGoogleLogin({
                credential: cred.credential,
              }); // new API call
              
              if (res?.data?.success) nav("/chat");
              else toast.error(res?.data?.detail || "Google sign-in failed");
            } catch {
              toast.error("Google sign-in failed");
            }
          }}
          onError={() => toast.error("Google sign-in failed")}
          width="100%"
        />
      </Card>
    </main>
  );
}
