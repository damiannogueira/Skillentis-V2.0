import { useTranslation } from "react-i18next";
import { getPaddleEnvironment } from "@/lib/paddle";

export function PaymentTestModeBanner({ inline = false }: { inline?: boolean }) {
  const { t } = useTranslation();
  if (getPaddleEnvironment() !== "sandbox") return null;
  return (
    <div
      role="status"
      className={
        inline
          ? "rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-foreground"
          : "w-full bg-accent/10 border-b border-accent/40 px-4 py-2 text-center text-sm text-foreground"
      }
    >
      {t("payments.testMode")}
    </div>
  );
}
