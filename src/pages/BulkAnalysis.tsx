import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, Loader2, Lock, Users, Download, Play, ArrowUpDown, CheckCircle2, XCircle, RefreshCw,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAccessControl } from "@/hooks/use-access-control";
import UpgradeModal from "@/components/UpgradeModal";
import { cleanGithubUsername, isValidGithubUsername } from "@/lib/github-username";
import { runSingleAnalysis, rowsToCsv, downloadCsv, type BulkRow } from "@/lib/bulk-analysis";
import { friendlyAnalysisError } from "@/lib/analysis-errors";

const MAX_USERS = 25;
const CONCURRENCY = 2;

type SortKey = "username" | "codexa" | "years" | "repos" | "followers";

const BulkAnalysis = () => {
  const { t } = useTranslation();
  const { canBulkAnalyze } = useAccessControl();
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [raw, setRaw] = useState("");
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [running, setRunning] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("codexa");
  const [sortAsc, setSortAsc] = useState(false);

  const parsed = useMemo(() => {
    const names = raw
      .split(/[\s,;\n]+/)
      .map((v) => cleanGithubUsername(v))
      .filter(Boolean);
    const unique = Array.from(new Set(names.map((n) => n.toLowerCase())));
    const valid = unique.filter(isValidGithubUsername).slice(0, MAX_USERS);
    const invalid = unique.filter((n) => !isValidGithubUsername(n));
    return { valid, invalid };
  }, [raw]);

  const done = rows.filter((r) => r.status === "done" || r.status === "error").length;

  const start = async () => {
    if (!parsed.valid.length || running) return;
    const initial: BulkRow[] = parsed.valid.map((username) => ({ username, status: "pending" }));
    setRows(initial);
    setRunning(true);

    const queue = [...parsed.valid];

    const worker = async () => {
      while (queue.length) {
        const username = queue.shift();
        if (!username) return;
        setRows((prev) =>
          prev.map((r) => (r.username === username ? { ...r, status: "running" } : r))
        );
        try {
          const result = await runSingleAnalysis(username);
          setRows((prev) =>
            prev.map((r) => (r.username === username ? { ...r, status: "done", result } : r))
          );
        } catch (err) {
          setRows((prev) =>
            prev.map((r) =>
              r.username === username
                ? { ...r, status: "error", error: err instanceof Error ? err.message : "Error" }
                : r
            )
          );
        }
      }
    };

    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    setRunning(false);
  };

  const retryRow = async (username: string) => {
    setRows((prev) => prev.map((r) => (r.username === username ? { ...r, status: "running", error: undefined } : r)));
    try {
      const result = await runSingleAnalysis(username);
      setRows((prev) => prev.map((r) => (r.username === username ? { ...r, status: "done", result } : r)));
    } catch (err) {
      setRows((prev) => prev.map((r) => (r.username === username ? { ...r, status: "error", error: err instanceof Error ? err.message : "Error" } : r)));
    }
  };

  const sorted = useMemo(() => {
    const value = (r: BulkRow) => {
      switch (sortKey) {
        case "username": return r.username;
        case "years": return r.result?.yearsActive ?? -1;
        case "repos": return r.result?.totalRepos ?? -1;
        case "followers": return r.result?.user.followers ?? -1;
        default: return r.result?.metrics.codexaIndex ?? -1;
      }
    };
    return [...rows].sort((a, b) => {
      const va = value(a); const vb = value(b);
      if (typeof va === "string" || typeof vb === "string") {
        return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
      }
      return sortAsc ? va - vb : vb - va;
    });
  }, [rows, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(key === "username"); }
  };

  if (!canBulkAnalyze) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <Helmet htmlAttributes={{ lang: t("seo.locale") === "es_ES" ? "es" : "en" }}>
          <title>{t("seo.bulk.title")}</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-sm">
          <Lock className="w-10 h-10 text-primary mx-auto mb-4" />
          <h1 className="font-display text-xl font-bold mb-2">{t("bulk.recruiterOnly")}</h1>
          <p className="text-muted-foreground text-sm mb-6">{t("bulk.recruiterDesc")}</p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <button
              onClick={() => setShowUpgrade(true)}
              className="h-10 px-6 rounded-lg bg-primary text-primary-foreground font-display font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              {t("compare.viewPlans")}
            </button>
            <Link to="/" className="h-10 px-6 rounded-lg border border-border bg-card text-foreground font-display font-semibold text-sm hover:bg-accent/10 transition-colors inline-flex items-center justify-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              {t("common.backHome")}
            </Link>
          </div>
          <UpgradeModal open={showUpgrade} onClose={() => setShowUpgrade(false)} feature={t("bulk.feature")} />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Helmet htmlAttributes={{ lang: t("seo.locale") === "es_ES" ? "es" : "en" }}>
        <title>{t("seo.bulk.title")}</title>
        <meta name="description" content={t("bulk.subtitle")} />
        <meta name="robots" content="noindex" />
      </Helmet>

      <header className="border-b border-border bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container max-w-6xl mx-auto px-6 h-14 flex items-center gap-4">
          <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span className="font-display text-lg font-bold tracking-tight">
            <span className="text-foreground">Skill</span>
            <span className="text-primary">entis</span>
          </span>
          <span className="text-xs text-muted-foreground font-display">/ {t("bulk.nav")}</span>
        </div>
      </header>

      <main className="container max-w-6xl mx-auto px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3 px-3 py-1.5 rounded-full border border-border bg-card">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-xs font-display font-semibold">{t("bulk.badge")}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">{t("bulk.title")}</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">{t("bulk.subtitle")}</p>
        </motion.div>

        <div className="p-6 rounded-xl bg-card border border-border mb-8">
          <label htmlFor="bulk-input" className="text-xs font-display font-semibold text-muted-foreground mb-2 block">
            {t("bulk.inputLabel", { max: MAX_USERS })}
          </label>
          <textarea
            id="bulk-input"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={5}
            placeholder={"torvalds\ngaearon\nsindresorhus"}
            className="w-full rounded-lg bg-background border border-border p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
            <p className="text-xs text-muted-foreground">
              {t("bulk.detected", { count: parsed.valid.length })}
              {parsed.invalid.length > 0 && (
                <span className="text-destructive"> · {t("bulk.invalid", { list: parsed.invalid.join(", ") })}</span>
              )}
            </p>
            <div className="flex gap-2">
              <button
                onClick={start}
                disabled={!parsed.valid.length || running}
                className="h-10 px-5 rounded-lg bg-primary text-primary-foreground font-display text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                {running ? t("bulk.running", { done, total: rows.length }) : t("bulk.start")}
              </button>
              <button
                onClick={() => downloadCsv(`skillentis-bulk-${Date.now()}.csv`, rowsToCsv(sorted))}
                disabled={!rows.some((r) => r.status === "done")}
                className="h-10 px-5 rounded-lg border border-border bg-background text-foreground font-display text-sm font-semibold inline-flex items-center gap-2 hover:bg-accent/10 transition-colors disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                {t("bulk.exportCsv")}
              </button>
            </div>
          </div>

          {rows.length > 0 && (
            <div className="mt-4 h-1.5 rounded-full bg-muted overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-primary"
                animate={{ width: `${rows.length ? (done / rows.length) * 100 : 0}%` }}
              />
            </div>
          )}
        </div>

        {rows.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-12">{t("bulk.empty")}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  {([
                    ["username", t("bulk.table.developer")],
                    ["codexa", t("bulk.table.codexa")],
                    ["years", t("bulk.table.years")],
                    ["repos", t("bulk.table.repos")],
                    ["followers", t("bulk.table.followers")],
                  ] as [SortKey, string][]).map(([key, label]) => (
                    <th key={key} className="text-left font-display text-xs font-semibold px-4 py-3">
                      <button onClick={() => toggleSort(key)} className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                        {label}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  ))}
                  <th className="text-left font-display text-xs font-semibold px-4 py-3">{t("bulk.table.languages")}</th>
                  <th className="text-left font-display text-xs font-semibold px-4 py-3">{t("bulk.table.status")}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.username} className="border-b border-border/50 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        {r.result?.user.avatar_url && (
                          <img src={r.result.user.avatar_url} alt="" className="w-6 h-6 rounded-full border border-border" />
                        )}
                        <Link to={`/dashboard/${r.username}`} className="truncate hover:text-primary transition-colors">
                          {r.username}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-display font-bold">
                      {r.result ? r.result.metrics.codexaIndex : "—"}
                    </td>
                    <td className="px-4 py-3">{r.result?.yearsActive ?? "—"}</td>
                    <td className="px-4 py-3">{r.result?.totalRepos ?? "—"}</td>
                    <td className="px-4 py-3">{r.result?.user.followers ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground truncate max-w-[180px]">
                      {r.result?.topLanguages.slice(0, 3).join(", ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      {r.status === "done" && <CheckCircle2 className="w-4 h-4 text-primary" />}
                      {r.status === "error" && (
                        <div className="flex items-center gap-2 text-xs text-destructive" title={friendlyAnalysisError(t, r.error, r.username).description}>
                          <XCircle className="w-4 h-4 shrink-0" />
                          <span>{friendlyAnalysisError(t, r.error, r.username).title}</span>
                          <button type="button" onClick={() => retryRow(r.username)} className="inline-flex items-center gap-1 underline text-foreground hover:text-primary shrink-0">
                            <RefreshCw className="w-3 h-3" /> {t("bulk.retry")}
                          </button>
                        </div>
                      )}
                      {r.status === "running" && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                      {r.status === "pending" && <span className="text-xs text-muted-foreground">{t("bulk.pending")}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default BulkAnalysis;
