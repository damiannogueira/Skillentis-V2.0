import type { TFunction } from "i18next";

/** Maps raw auth error messages to friendly, translated text. */
export function friendlyAuthError(t: TFunction, message?: string): string {
  const m = (message || "").toLowerCase();
  if (m.includes("weak") || m.includes("pwned") || m.includes("easy to guess")) return t("auth.errors.pwned");
  if (m.includes("invalid login") || m.includes("invalid credentials")) return t("auth.errors.invalidCredentials");
  if (m.includes("email not confirmed")) return t("auth.errors.notConfirmed");
  if (m.includes("already registered") || m.includes("already exists")) return t("auth.errors.alreadyRegistered");
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return t("auth.errors.rateLimit");
  if (m.includes("invalid") && m.includes("email")) return t("auth.errors.invalidEmail");
  return t("auth.errors.generic");
}
