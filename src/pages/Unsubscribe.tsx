import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Helmet } from "react-helmet-async";
import { Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const [state, setState] = useState<"loading" | "valid" | "done" | "invalid" | "error">("loading");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    if (!token) { setState("invalid"); return; }
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    }).then(async response => {
      const data = await response.json();
      if (!cancelled) setState(data.reason === "already_unsubscribed" ? "done" : data.valid ? "valid" : "invalid");
    }).catch(() => { if (!cancelled) setState("error"); });
    return () => { cancelled = true; };
  }, [token]);
  async function confirm() {
    if (!token) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
      setState(!error && (data?.success || data?.reason === "already_unsubscribed") ? "done" : "error");
    } catch { setState("error"); }
    finally { setBusy(false); }
  }
  const title = en ? "Email preferences | Skillentis" : "Preferencias de correo | Skillentis";
  const description = en ? "Manage your Skillentis app emails." : "Gestiona los correos de Skillentis.";
  return <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
    <Helmet><title>{title}</title><meta name="description" content={description} /><meta property="og:title" content={title} /><meta property="og:description" content={description} /><meta name="robots" content="noindex" /></Helmet>
    <section className="w-full max-w-lg space-y-6 py-12">
      <Link to="/" className="text-primary font-display text-xl">Skillentis</Link>
      <Mail className="h-8 w-8 text-primary" />
      <h1 className="font-display text-2xl">{en ? "Email preferences" : "Preferencias de correo"}</h1>
      {state === "loading" ? <Loader2 aria-label={en ? "Loading" : "Cargando"} className="animate-spin" /> : <>
        <p className="text-muted-foreground">{state === "valid" ? (en ? "Stop receiving app emails? Sign-in and password recovery emails will continue." : "¿Dejar de recibir correos de la app? Seguirás recibiendo correos de acceso y recuperación de contraseña.") : state === "done" ? (en ? "You have unsubscribed from app emails." : "Ya no recibirás correos de la app.") : state === "invalid" ? (en ? "This link is invalid or expired." : "Este enlace no es válido o ha caducado.") : (en ? "We couldn't update your preference. Please try again." : "No pudimos actualizar tu preferencia. Inténtalo otra vez.")}</p>
        {(state === "valid" || state === "error") && token && <Button onClick={confirm} disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{en ? "Confirm unsubscribe" : "Confirmar baja"}</Button>}
      </>}
      <div><Button variant="link" asChild><Link to="/">{en ? "Back to home" : "Volver al inicio"}</Link></Button></div>
    </section>
  </main>;
}