import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const FullScreenLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <Loader2 className="w-6 h-6 animate-spin text-primary" />
  </div>
);

/**
 * Blocks rendering of any child route until the auth session has finished
 * hydrating. Prevents components from running queries with an undefined user.
 */
export const SessionGate = ({ children }: { children: ReactNode }) => {
  const { loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return <>{children}</>;
};

/**
 * Requires an authenticated user. Waits for hydration first, then redirects
 * unauthenticated visitors to /auth preserving the intended destination.
 */
export const RequireAuth = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
};
