import { Toaster } from "sonner";
import AppRouteProvider from "@/providers/AppRouteProvider";
import QueryProvider from "@/providers/QueryProvider";
import { GoogleOAuthProvider } from "@react-oauth/google";
import appConfig from "./config/config";


export default function App() {
  return (
    <QueryProvider>
      <GoogleOAuthProvider clientId={appConfig.google.clientId}>
        <AppRouteProvider />
        <Toaster position="top-center" />
      </GoogleOAuthProvider>
    </QueryProvider>
  );
}
