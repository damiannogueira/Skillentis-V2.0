import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import { getPaddleEnvironment } from "@/lib/paddle";

type AppRole = "free" | "pro" | "pro_recruiter";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  role: AppRole;
  githubUsername: string | null;
  publicProfile: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  role: "free",
  githubUsername: null,
  publicProfile: true,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole>("free");
  const [githubUsername, setGithubUsername] = useState<string | null>(null);
  const [publicProfile, setPublicProfile] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    // Effective role is derived from the active subscription (single source of
    // truth), so access expires automatically at the end of the paid period.
    const [{ data: effectiveRole }, { data: profileData }] = await Promise.all([
      supabase.rpc("get_effective_role", { _user_id: userId, _env: getPaddleEnvironment() }),
      supabase.from("profiles").select("github_username, public_profile").eq("id", userId).maybeSingle(),
    ]);

    setRole(((effectiveRole as AppRole | null) ?? "free"));

    setGithubUsername((profileData as any)?.github_username ?? null);
    setPublicProfile((profileData as any)?.public_profile ?? true);
    setLoading(false);
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => fetchProfile(session.user.id), 0);
        } else {
          setRole("free");
          setGithubUsername(null);
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Refresh the effective role whenever the user's subscription changes
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`role-subs-${user.id}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "subscriptions",
        filter: `user_id=eq.${user.id}`,
      }, () => { fetchProfile(user.id); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setRole("free");
    setGithubUsername(null);
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  return (
    <AuthContext.Provider value={{ user, session, role, githubUsername, publicProfile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
