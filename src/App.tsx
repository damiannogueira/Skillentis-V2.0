import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { PWAInstallProvider } from "@/hooks/use-pwa-install";
import { AuthProvider } from "@/hooks/use-auth";
import { AnalysisWatcherProvider } from "@/hooks/use-analysis-watcher";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import PublicProfile from "./pages/PublicProfile";
import Compare from "./pages/Compare";
import BulkAnalysis from "./pages/BulkAnalysis";
import Leaderboard from "./pages/Leaderboard";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import ResetPassword from "./pages/ResetPassword";
import Settings from "./pages/Settings";
import Pricing from "./pages/Pricing";
import NotFound from "./pages/NotFound";
import Terms from "./pages/legal/Terms";
import Refunds from "./pages/legal/Refunds";
import Privacy from "./pages/legal/Privacy";
import Unsubscribe from "./pages/Unsubscribe";
import InstallPWA from "./components/InstallPWA";
import OnboardingTour from "./components/OnboardingTour";
import { SessionGate, RequireAuth } from "./components/RouteGuards";
import { Navigate } from "react-router-dom";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <PWAInstallProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <InstallPWA />
            <BrowserRouter>
              <AnalysisWatcherProvider>
              <OnboardingTour />
              <SessionGate>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/profile/:username" element={<PublicProfile />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/pricing" element={<Pricing />} />
                  <Route path="/compare" element={<RequireAuth><Compare /></RequireAuth>} />
                  <Route path="/bulk" element={<RequireAuth><BulkAnalysis /></RequireAuth>} />

                  <Route path="/dashboard/:username" element={<RequireAuth><Dashboard /></RequireAuth>} />
                  <Route path="/dashboard" element={<Navigate to="/" replace />} />
                  <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/refunds" element={<Refunds />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/unsubscribe" element={<Unsubscribe />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </SessionGate>
              </AnalysisWatcherProvider>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </PWAInstallProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
