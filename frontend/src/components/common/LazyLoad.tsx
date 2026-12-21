import { lazy, Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Spinner } from "@/components/ui";


const LazyLoader = () => {
  return (
    <Suspense fallback={<Spinner />}>
      <Outlet />
    </Suspense>
  );
};


const AuthPage = lazy(() => import("@/pages/Auth"));
const DocumentsPage = lazy(() => import("@/pages/Documents"));
const ChatPage = lazy(() => import("@/pages/Chat"));
const KnowledgeBasePage = lazy(() => import("@/pages/KnowledgeBase"));
const SettingsPage = lazy(() => import("@/pages/Settings"));
const APIPage = lazy(() => import("@/pages/API"));



export {
  AuthPage,
  DocumentsPage,
  ChatPage,
  KnowledgeBasePage,
  SettingsPage,
  APIPage
}

export default LazyLoader;