import { Crown, ExternalLink, Loader2, AlertTriangle, ArrowLeftRight, XCircle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useSubscription } from "@/hooks/use-subscription";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { getPaddleEnvironment } from "@/lib/paddle";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";


const planLabel = (productId: string | undefined) => {
  if (productId === "pro_recruiter_plan") return "Pro Recruiter";
  if (productId === "pro_plan") return "Pro";
  return "Free";
};

export function SubscriptionSection() {
  const { t } = useTranslation();
  const priceLabel: Record<string, string> = {
    pro_monthly: `Pro · $9${t("subscription.perMonth")}`,
    pro_yearly: `Pro · $90${t("subscription.perYear")}`,
    recruiter_monthly: `Pro Recruiter · $29${t("subscription.perMonth")}`,
    recruiter_yearly: `Pro Recruiter · $290${t("subscription.perYear")}`,
  };
  const { subscription, isActive, isTrialing, isPastDue, loading, refresh } = useSubscription();
  const { refreshProfile } = useAuth();
  const [opening, setOpening] = useState(false);
  const [changing, setChanging] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const navigate = useNavigate();

  const cancelSubscription = async () => {
    setCancelling(true);
    try {
      const { data, error } = await supabase.functions.invoke("cancel-subscription", {
        body: { environment: getPaddleEnvironment() },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast.success(t("subscription.cancelSuccess"));
      await refresh();
      await refreshProfile();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("subscription.cancelError"));
    } finally {
      setCancelling(false);
    }
  };


  const openPortal = async () => {
    setOpening(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal", {
        body: { environment: getPaddleEnvironment() },
      });
      if (error || !data?.overviewUrl) throw new Error(error?.message || t("subscription.portalError"));
      window.open(data.overviewUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("subscription.portalError"));
    } finally {
      setOpening(false);
    }
  };

  const changePlan = async (priceId: string) => {
    setChanging(priceId);
    try {
      const { data, error } = await supabase.functions.invoke("change-plan", {
        body: { priceId, environment: getPaddleEnvironment() },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast.success(t("subscription.planChanged"));
      await refresh();
      await refreshProfile();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("subscription.planChangeError"));
    } finally {
      setChanging(null);
    }
  };

  if (loading) return null;

  const currentPrice = subscription?.price_id;
  const alternatives = ["pro_monthly", "pro_yearly", "recruiter_monthly", "recruiter_yearly"].filter(
    (p) => p !== currentPrice
  );

  return (
    <div className="mt-6 space-y-5 p-6 rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 mb-1">
        <Crown className="w-4 h-4 text-primary" />
        <h2 className="font-display font-semibold text-base">{t("subscription.title")}</h2>
      </div>
      <PaymentTestModeBanner inline />

      {!isActive ? (
        <>
          <p className="text-sm text-muted-foreground">{t("subscription.freeDesc")}</p>
          <Button onClick={() => navigate("/pricing")} className="w-full sm:w-auto">
            {t("subscription.viewPlans")}
          </Button>
        </>
      ) : (
        <>
          {isPastDue && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
              <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
              <div className="space-y-2">
                <p className="text-sm text-destructive">{t("subscription.pastDue")}</p>
                <Button size="sm" variant="outline" onClick={openPortal} disabled={opening}>
                  {t("subscription.updatePayment")}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <p className="text-sm">
              <span className="text-muted-foreground">{t("subscription.currentPlan")}: </span>
              <strong className="font-display">{planLabel(subscription?.product_id)}</strong>
              <span className="ml-2 text-xs px-2 py-0.5 rounded bg-primary/15 text-primary capitalize">
                {subscription?.status ? t(`subscription.statusLabels.${subscription.status}`, { defaultValue: subscription.status }) : ""}
              </span>
            </p>
            {subscription?.current_period_end && (
              <p className="text-xs text-muted-foreground">
                {isTrialing
                  ? t("subscription.trialUntil", { date: new Date(subscription.current_period_end).toLocaleDateString() })
                  : subscription.cancel_at_period_end || subscription.status === "canceled"
                  ? t("subscription.endsOn", { date: new Date(subscription.current_period_end).toLocaleDateString() })
                  : t("subscription.renewsOn", { date: new Date(subscription.current_period_end).toLocaleDateString() })}
              </p>
            )}
          </div>

          {subscription?.status !== "canceled" && !subscription?.cancel_at_period_end && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-display font-semibold text-muted-foreground flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {t("subscription.changePlan")}
              </p>
              <div className="flex flex-wrap gap-2">
                {alternatives.map((p) => (
                  <Button
                    key={p}
                    size="sm"
                    variant="outline"
                    disabled={!!changing}
                    onClick={() => changePlan(p)}
                  >
                    {changing === p && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                    {priceLabel[p]}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t("subscription.prorationNote")}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={openPortal} disabled={opening} className="gap-2">
              {opening ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
              {t("subscription.managePortal")}
            </Button>

            {subscription?.status !== "canceled" && !subscription?.cancel_at_period_end && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" disabled={cancelling} className="gap-2 text-destructive hover:text-destructive">
                    {cancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                    {t("subscription.cancelCta")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("subscription.cancelConfirmTitle")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {subscription?.current_period_end
                        ? t("subscription.cancelConfirmDesc", {
                            date: new Date(subscription.current_period_end).toLocaleDateString(),
                          })
                        : t("subscription.cancelConfirmDescNoDate")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={cancelSubscription}>
                      {t("subscription.cancelConfirmCta")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>

        </>
      )}
    </div>
  );
}
