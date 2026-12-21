import { useState, type ChangeEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { Button, Card, Input } from "./ui";
import AIAssistantAvatar from "@/components/common/AIAsstAvatar";
import { toast } from "sonner";
import { authLogin, authGoogleLogin } from "@/services/apis/api";
import AppConfig from "@/config/config";
import useAuthStore from "@/store/auth.store";


export default function Login() {
  const [_, setSearchParams] = useSearchParams();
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
        useAuthStore.setState({ isAuthenticated: true });
        nav("/chat");
      }
      if (!isSuccess) {
        toast.error(res?.data?.detail || "Login failed");
      }
    } catch (error) {
      console.log(error)
    } finally {
      setLoading(false);
    }
  }
  
  const switchToRegister = () => {
    setSearchParams((prevParams) => {
      prevParams.set("auth", "register");
      return prevParams;
    });
  }

  return (
    <main className="grid relative bg-black min-h-screen place-items-center">
      <div
        className="absolute inset-0 z-0"
        style={{
          background: "radial-gradient(125% 125% at 50% 90%, #f2f2f2 40%, #2f0c56 60%)",
        }}
      />
      
      <Card className="absolute w-full max-w-md p-7 border-none sm:shadow-2xl overflow-hidden">
        <div className="text-center">
          <div className="mx-auto grid size-18 place-items-center rounded-full bg-purple-100 text-white animate-[rotateX_2s_linear_infinite] transition-all">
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

        <Button className="w-full mt-4" variant="outline" onClick={switchToRegister}>
          Register
        </Button>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          or
          <div className="h-px flex-1 bg-border" />
        </div>

        <GoogleLogin
          onSuccess={async (cred) => {
            try {
              const res = await authGoogleLogin({ credential: cred.credential });
              if (res?.data?.success) { 
                useAuthStore.setState({ isAuthenticated: true });
                nav("/chat");
              } else { 
                toast.error(res?.data?.detail || "Google sign-in failed");
              }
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
