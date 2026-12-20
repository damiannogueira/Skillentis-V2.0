import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import i18n from "@/i18n";
import { getPaddleEnvironment } from "@/lib/paddle";
import type { AnalysisResult } from "@/lib/analysis-engine";
import { requestNotificationPermission, showNotification } from "@/lib/notifications";
import { cacheAnalysis, getCachedAnalysis } from "@/lib/offline-cache";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useAnalysisWatcher } from "@/hooks/use-analysis-watcher";

type JobStatus = "queued" | "running" | "partial" | "complete" | "error";

interface JobState {
  status: JobStatus;
  progress: number;
  message: string | null;
}

export function useGitHubAnalysis(username: string | undefined, options?: { compare?: boolean }) {
  const compare = options?.compare === true;
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(Boolean(username));
  const [error, setError] = useState<string | null>(null);
  const [cachedAt, setCachedAt] = useState<number | undefined>();
  const [attempt, setAttempt] = useState(0);
  const isOnline = useOnlineStatus();
  const { track } = useAnalysisWatcher();
  const [jobState, setJobState] = useState<JobState>({
    status: "queued",
    progress: 0,
    message: null,
  });

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!username) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }

    // Offline: serve cached data immediately
    if (!isOnline) {
      const cached = getCachedAnalysis(username);
      if (cached) {
        setResult(cached.result);
        setCachedAt(cached.cachedAt);
        setJobState({ status: "complete", progress: 100, message: i18n.t("dashboard.loadedFromCache") });
        setLoading(false);
      } else {
        setError(i18n.t("dashboard.errorConnectionDesc"));
        setLoading(false);
      }
      return;
    }

    let cancelled = false;
    let pollInterval: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    setLoading(true);
    setError(null);
    setCachedAt(undefined);
    setJobState({ status: "queued", progress: 5, message: i18n.t("dashboard.startingAnalysis") });

    // Request notification permission early
    requestNotificationPermission();

    const notifyComplete = (user: string) => {
      showNotification(
        i18n.t("dashboard.analysisComplete"),
        i18n.t("notifications.analysisComplete", { username: user }),
        () => window.focus()
      );
    };

    const startPipeline = async () => {
      try {
        // Always run analysis through the server pipeline so auth and quotas are enforced
        const { data, error: invokeError } = await supabase.functions.invoke(
          "analyze-pipeline",
          { body: { username, environment: getPaddleEnvironment(), lang: i18n.language?.startsWith("en") ? "en" : "es", ...(compare ? { compare: true } : {}) } }
        );

        if (invokeError || !data?.jobId) {
          if (!cancelled) {
            const msg =
              (typeof data?.error === "string" && data.error) ||
              invokeError?.message ||
              "Failed to start analysis";
            setError(msg);
            setLoading(false);
          }
          return;
        }

        const jobId = data.jobId;
        const reused = data.reused === true;
        if (!reused) track(jobId, username);

        // Poll job status
        const pollJob = async () => {
          const { data: job } = await supabase
            .from("analysis_jobs")
            .select("status, progress, message, result, error_message")
            .eq("id", jobId)
            .single();

          if (cancelled || !job) return;

          setJobState({
            status: job.status as JobStatus,
            progress: job.progress || 0,
            message: job.message,
          });

          if (job.status === "complete" && job.result) {
            if (pollInterval) clearInterval(pollInterval);
            if (timeoutId) clearTimeout(timeoutId);
            setResult(job.result as unknown as AnalysisResult);
            cacheAnalysis(username, job.result as unknown as AnalysisResult);
            setLoading(false);
            if (!reused) notifyComplete(username);
          } else if (job.status === "error") {
            if (pollInterval) clearInterval(pollInterval);
            if (timeoutId) clearTimeout(timeoutId);
            setError(job.error_message || "Analysis failed");
            setLoading(false);
          }
        };

        // Start polling every 1.5s
        pollInterval = setInterval(pollJob, 1500);
        // Also poll immediately
        await pollJob();

        // Timeout after 90s
        timeoutId = setTimeout(() => {
          if (cancelled) return;
          if (pollInterval) clearInterval(pollInterval);
          setError("Analysis timed out");
          setLoading(false);
        }, 90000);

      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to analyze");
          setLoading(false);
        }
      }
    };

    startPipeline();

    return () => {
      cancelled = true;
      if (pollInterval) clearInterval(pollInterval);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [username, isOnline, attempt, compare]);

  return { result, loading, error, jobState, cachedAt, retry };
}
