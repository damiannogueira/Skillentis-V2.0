import { supabase } from "@/integrations/supabase/client";
import { getPaddleEnvironment } from "@/lib/paddle";
import type { AnalysisResult } from "@/lib/analysis-engine";

const POLL_MS = 1500;
const TIMEOUT_MS = 90000;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Runs a single bulk analysis strictly through the server pipeline so
 * Pro Recruiter entitlements are always enforced server-side.
 */
export async function runSingleAnalysis(username: string): Promise<AnalysisResult> {
  const { data, error } = await supabase.functions.invoke("analyze-pipeline", {
    body: { username, environment: getPaddleEnvironment(), notify: false, bulk: true },
  });
  if (error) {
    throw new Error(error.message || "Analysis request rejected");
  }
  const jobId: string | undefined = data?.jobId;
  if (!jobId) {
    throw new Error(data?.error || "Failed to start analysis job");
  }

  const startedAt = Date.now();
  while (Date.now() - startedAt < TIMEOUT_MS) {
    const { data: job } = await supabase
      .from("analysis_jobs")
      .select("status, result, error_message")
      .eq("id", jobId)
      .single();

    if (job?.status === "complete" && job.result) {
      return job.result as unknown as AnalysisResult;
    }
    if (job?.status === "error") {
      throw new Error(job.error_message || "Analysis failed");
    }
    await sleep(POLL_MS);
  }

  throw new Error("Analysis timed out");
}

export interface BulkRow {
  username: string;
  status: "pending" | "running" | "done" | "error";
  result?: AnalysisResult;
  error?: string;
}

export function rowsToCsv(rows: BulkRow[]): string {
  const header = [
    "username",
    "name",
    "codexa_index",
    "consistency",
    "architecture",
    "scope",
    "collaboration",
    "practices",
    "years_active",
    "total_repos",
    "followers",
    "top_languages",
    "status",
  ];

  const escape = (v: unknown) => {
    if (v === undefined || v === null) return "";
    let s = String(v);
    if (typeof v !== "number" && /^[\t\r ]*[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const lines = rows.map((r) => {
    const m = r.result?.metrics;
    return [
      r.username,
      r.result?.user.name ?? "",
      m?.codexaIndex ?? "",
      m?.consistency ?? "",
      m?.architecture ?? "",
      m?.scope ?? "",
      m?.collaboration ?? "",
      m?.practices ?? "",
      r.result?.yearsActive ?? "",
      r.result?.totalRepos ?? "",
      r.result?.user.followers ?? "",
      r.result?.topLanguages?.join(" | ") ?? "",
      r.status === "error" ? `error: ${r.error ?? ""}` : r.status,
    ]
      .map(escape)
      .join(",");
  });

  return [header.join(","), ...lines].join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
