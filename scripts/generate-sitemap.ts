// Runs before `vite dev` and `vite build` (predev/prebuild); writes public/sitemap.xml.
// Includes static routes + top public profiles from analysis_jobs (public.public_profile).

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const BASE_URL = "https://skillentisapp.com";
const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || "https://psaknkusyyztbethafov.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "";

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: string;
}

const staticEntries: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/pricing", changefreq: "monthly", priority: "0.8" },
  { path: "/leaderboard", changefreq: "daily", priority: "0.7" },
  { path: "/compare", changefreq: "monthly", priority: "0.6" },
];

async function fetchTopProfiles(): Promise<SitemapEntry[]> {
  if (!SUPABASE_ANON_KEY) {
    console.warn("[sitemap] No Supabase anon key available; skipping dynamic profiles");
    return [{ path: "/profile/torvalds", changefreq: "weekly", priority: "0.6" }];
  }

  try {
    // Latest completed job per username (most recent 200), then dedupe.
    const url = `${SUPABASE_URL}/rest/v1/analysis_jobs?select=username,completed_at&status=eq.complete&order=completed_at.desc.nullslast&limit=500`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    });
    if (!res.ok) {
      console.warn(`[sitemap] Fetch failed: ${res.status}`);
      return [{ path: "/profile/torvalds", changefreq: "weekly", priority: "0.6" }];
    }
    const rows = (await res.json()) as { username: string; completed_at: string | null }[];
    const seen = new Map<string, string | null>();
    for (const r of rows) {
      if (!r.username) continue;
      const key = r.username.toLowerCase();
      if (!seen.has(key)) seen.set(key, r.completed_at);
    }
    const entries: SitemapEntry[] = Array.from(seen.entries())
      .slice(0, 200)
      .map(([username, completed_at]) => ({
        path: `/profile/${encodeURIComponent(username)}`,
        lastmod: completed_at ? completed_at.slice(0, 10) : undefined,
        changefreq: "weekly",
        priority: "0.6",
      }));
    if (!entries.some((e) => e.path.toLowerCase() === "/profile/torvalds")) {
      entries.push({ path: "/profile/torvalds", changefreq: "weekly", priority: "0.6" });
    }
    return entries;
  } catch (err) {
    console.warn("[sitemap] Error fetching profiles:", err);
    return [{ path: "/profile/torvalds", changefreq: "weekly", priority: "0.6" }];
  }
}

function generateSitemap(entries: SitemapEntry[]) {
  const urls = entries.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
    "",
  ].join("\n");
}

async function main() {
  const dynamicEntries = await fetchTopProfiles();
  const entries = [...staticEntries, ...dynamicEntries];
  writeFileSync(resolve("public/sitemap.xml"), generateSitemap(entries));
  console.log(`sitemap.xml written (${entries.length} entries)`);
}

main();
