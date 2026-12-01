import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, CircleAlert } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

const AuthCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const rawTarget = searchParams.get("redirect") || "/";
  const redirectTo = /^\/(?![/\\])/.test(rawTarget) && !rawTarget.includes('\\') ? rawTarget : "/";
  const [isSignup] = useState(() => searchParams.get("flow") === "signup" || new URLSearchParams(window.location.hash.slice(1)).get("type") === "signup");
  const [status, setStatus] = useState<"loading" | "verified" | "error">("loading");
  const completion = useRef<Promise<"verified" | "error" | "signed-in"> | null>(null);
  const lang = searchParams.get("lang");

  useEffect(() => {
    if ((lang === "es" || lang === "en") && i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [lang, i18n]);

  useEffect(() => {
    let cancelled = false;
    if (!completion.current) completion.current = (async () => {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      if (searchParams.has("error") || hash.has("error")) return "error";
      // The auth client processes the verification credentials; validate with the server.
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user || (isSignup && !data.user.email_confirmed_at)) {
        return "error";
      }
      const u = data.user;
      if (u.email) {
        await supabase.functions.invoke("send-transactional-email", {
          body: {
            templateName: "welcome",
            recipientEmail: u.email,
            idempotencyKey: `welcome-${u.id}`,
            templateData: { lang: (lang || i18n.language)?.startsWith("en") ? "en" : "es" },
          },
        }).catch(() => {});
      }
      if (isSignup) {
        const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
        if (signOutError) return "error";
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        return "verified";
      }
      return "signed-in";
    })().catch(() => "error" as const);
    completion.current.then((result) => {
      if (cancelled) return;
      if (result === "signed-in") {
        toast.success(t("auth.welcome", { defaultValue: "Welcome!" }));
        navigate(redirectTo, { replace: true });
      } else setStatus(result);
    });
    return () => {
      cancelled = true;
    };
  }, [navigate, t, i18n, redirectTo, isSignup, lang, searchParams]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Helmet><title>{t("auth.confirmedTitle")} — Skillentis</title><meta name="robots" content="noindex" /></Helmet>
      <div className="w-full max-w-sm text-center flex flex-col items-center gap-4">
        <p className="font-display text-3xl font-bold">Skill<span className="text-primary">entis</span></p>
        {status === "loading" ? <><Loader2 className="w-6 h-6 animate-spin text-primary" /><p className="text-sm text-muted-foreground">{t("common.loading")}</p></> : <>
          {status === "verified" ? <CheckCircle2 className="w-12 h-12 text-primary" /> : <CircleAlert className="w-12 h-12 text-destructive" />}
          <h1 className="font-display text-2xl font-bold">{t(status === "verified" ? "auth.confirmedTitle" : "auth.confirmationErrorTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t(status === "verified" ? "auth.confirmedDesc" : "auth.confirmationErrorDesc")}</p>
          <Button asChild className="w-full"><Link to={`/auth?redirect=${encodeURIComponent(redirectTo)}`}>{t("auth.loginAction")}</Link></Button>
        </>}
      </div>
    </div>
  );
};

export default AuthCallback;
