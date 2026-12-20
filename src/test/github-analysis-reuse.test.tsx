import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AnalysisResult } from "@/lib/analysis-engine";
import { useGitHubAnalysis } from "@/hooks/use-github-analysis";

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  from: vi.fn(),
  track: vi.fn(),
  requestNotificationPermission: vi.fn(),
  showNotification: vi.fn(),
  cacheAnalysis: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: { invoke: mocks.invoke },
    from: mocks.from,
  },
}));
vi.mock("@/hooks/use-analysis-watcher", () => ({
  useAnalysisWatcher: () => ({ track: mocks.track }),
}));
vi.mock("@/hooks/use-online-status", () => ({ useOnlineStatus: () => true }));
vi.mock("@/lib/notifications", () => ({
  requestNotificationPermission: mocks.requestNotificationPermission,
  showNotification: mocks.showNotification,
}));
vi.mock("@/lib/offline-cache", () => ({
  cacheAnalysis: mocks.cacheAnalysis,
  getCachedAnalysis: vi.fn(),
}));
vi.mock("@/lib/paddle", () => ({ getPaddleEnvironment: () => "sandbox" }));

describe("useGitHubAnalysis saved-result reuse", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reopens the same Free analysis without tracking a new job or notifying again", async () => {
    const result = {
      user: { login: "octocat", name: "The Octocat" },
      metrics: { codexaIndex: 42 },
    } as AnalysisResult;

    mocks.invoke.mockResolvedValue({
      data: { ok: true, jobId: "saved-job", reused: true },
      error: null,
    });

    const single = vi.fn().mockResolvedValue({
      data: {
        status: "complete",
        progress: 100,
        message: "Analysis complete",
        result,
        error_message: null,
      },
    });
    const eq = vi.fn().mockReturnValue({ single });
    const select = vi.fn().mockReturnValue({ eq });
    mocks.from.mockReturnValue({ select });

    const { result: hook, unmount } = renderHook(() => useGitHubAnalysis("octocat"));

    await waitFor(() => expect(hook.current.result).toEqual(result));

    expect(hook.current.error).toBeNull();
    expect(mocks.invoke).toHaveBeenCalledWith(
      "analyze-pipeline",
      expect.objectContaining({ body: expect.objectContaining({ username: "octocat" }) }),
    );
    expect(mocks.track).not.toHaveBeenCalled();
    expect(mocks.showNotification).not.toHaveBeenCalled();
    expect(mocks.cacheAnalysis).toHaveBeenCalledWith("octocat", result);
    unmount();
  });

  it("marks analyses started from the comparison so the server can require Pro", async () => {
    mocks.invoke.mockResolvedValue({
      data: { error: "Pro plan required for comparison." },
      error: { message: "non-2xx" },
    });

    const { result: hook, unmount } = renderHook(() => useGitHubAnalysis("octocat", { compare: true }));

    await waitFor(() => expect(hook.current.error).toBe("Pro plan required for comparison."));
    expect(hook.current.result).toBeNull();
    expect(mocks.invoke).toHaveBeenCalledWith(
      "analyze-pipeline",
      expect.objectContaining({ body: expect.objectContaining({ username: "octocat", compare: true }) }),
    );
    unmount();
  });
});
