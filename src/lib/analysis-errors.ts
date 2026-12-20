import type { TFunction } from "i18next";

export type AnalysisErrorKind = "not_found" | "rate_limit" | "connection" | "unknown";

export function friendlyAnalysisError(
  t: TFunction,
  error: string | null | undefined,
  username?: string,
): { kind: AnalysisErrorKind; title: string; description: string } {
  const msg = (error || "").toLowerCase();
  if (msg.includes("not found") || msg.includes("no encontrado") || msg.includes("404")) {
    return {
      kind: "not_found",
      title: t("dashboard.errorUserNotFound"),
      description: t("dashboard.errorUserNotFoundDesc", { username: username || "" }),
    };
  }
  if (msg.includes("rate limit") || msg.includes("429")) {
    return {
      kind: "rate_limit",
      title: t("dashboard.errorRateLimit"),
      description: t("dashboard.errorRateLimitDesc"),
    };
  }
  if (
    msg.includes("sin conexión") ||
    msg.includes("offline") ||
    msg.includes("network") ||
    msg.includes("failed to fetch") ||
    msg.includes("timed out") ||
    msg.includes("timeout")
  ) {
    return {
      kind: "connection",
      title: t("dashboard.errorConnection"),
      description: t("dashboard.errorConnectionDesc"),
    };
  }
  return {
    kind: "unknown",
    title: t("dashboard.failedTitle"),
    description: error || t("dashboard.unknownError"),
  };
}