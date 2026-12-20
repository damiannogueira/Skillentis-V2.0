// Runs before `vite dev` and `vite build` (predev/prebuild); writes public/sitemap.xml.
// Includes public static routes + up to 50 accessible profiles from public RPCs.

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { publicSitemapUsernames } from "../src/lib/sitemap-profiles";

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
  { path: "/terms", changefreq: "monthly", priority: "0.3" },
  { path: "/privacy", changefreq: "monthly", priority: "0.3" },
  { path: "/refunds", changefreq: "monthly", priority: "0.3" },
];

async function fetchTopProfiles(): Promise<SitemapEntry[]> {
  if (!SUPABASE_ANON_KEY) {
    console.warn("[sitemap] No publishable key available; using public static routes only");
    return [];
  }

  const rpc = async (name: string, body: Record<string, unknown>) => {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Public profile lookup failed: ${res.status}`);
    return res.json();
  };

  try {
    const rows = await rpc("get_leaderboard", { _period: "all", _limit: 50 });
    const usernames = await publicSitemapUsernames(rows, (username) =>
      rpc("get_public_profile_analysis", { _github_username: username }),
    );
    // These RPCs deliberately expose no per-profile content timestamp.
    // Omit lastmod rather than substitute generation/build time.
    return usernames.map((username) => ({
      path: `/profile/${encodeURIComponent(username)}`,
      changefreq: "weekly",
      priority: "0.6",
    }));
  } catch (err) {
    console.warn("[sitemap] Public lookup unavailable; using static routes only:", err);
    return [];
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
