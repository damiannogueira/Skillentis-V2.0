import { describe, it, expect } from "vitest";
import { friendlyAnalysisError } from "@/lib/analysis-errors";

const t = ((key: string, opts?: Record<string, string>) =>
  opts?.username ? `${key}:${opts.username}` : key) as any;

describe("friendlyAnalysisError", () => {
  it("classifies GitHub user not found", () => {
    const res = friendlyAnalysisError(t, "User not found (404)", "ghost999");
    expect(res.kind).toBe("not_found");
    expect(res.title).toBe("dashboard.errorUserNotFound");
    expect(res.description).toBe("dashboard.errorUserNotFoundDesc:ghost999");
  });

  it("classifies GitHub rate limit", () => {
    const res = friendlyAnalysisError(t, "API rate limit exceeded", "torvalds");
    expect(res.kind).toBe("rate_limit");
    expect(res.title).toBe("dashboard.errorRateLimit");
  });

  it("classifies network and timeout errors", () => {
    expect(friendlyAnalysisError(t, "Analysis timed out").kind).toBe("connection");
    expect(friendlyAnalysisError(t, "Failed to fetch").kind).toBe("connection");
  });

  it("falls back to generic error for unknown messages", () => {
    const res = friendlyAnalysisError(t, "Unexpected failure");
    expect(res.kind).toBe("unknown");
    expect(res.description).toBe("Unexpected failure");
  });
});
