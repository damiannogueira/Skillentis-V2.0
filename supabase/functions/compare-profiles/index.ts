import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

// Side-by-side comparison is a Pro feature. The entitlement is checked here,
// on the server, and the comparison itself is built here from the caller's
// own completed analyses, so the browser never decides who may compare.

const GITHUB_USERNAME_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const DEMO_USERNAMES = new Set(["torvalds"]);
const METRIC_KEYS = ["consistency", "architecture", "scope", "collaboration", "practices"] as const;

const BodySchema = z.object({
  usernameA: z.string().trim().regex(GITHUB_USERNAME_RE),
  usernameB: z.string().trim().regex(GITHUB_USERNAME_RE),
  environment: z.enum(["sandbox", "live"]).optional(),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

// deno-lint-ignore no-explicit-any
function toProfile(result: any) {
  const metrics: Record<string, number> = { codexaIndex: num(result?.metrics?.codexaIndex) };
  for (const key of METRIC_KEYS) metrics[key] = num(result?.metrics?.[key]);
  return {
    user: {
      login: String(result?.user?.login ?? ""),
      name: typeof result?.user?.name === "string" ? result.user.name : null,
      avatar_url: String(result?.user?.avatar_url ?? ""),
    },
    metrics,
    yearsActive: num(result?.yearsActive),
    totalRepos: num(result?.totalRepos),
    topLanguages: Array.isArray(result?.topLanguages)
      ? result.topLanguages.filter((l: unknown) => typeof l === "string").slice(0, 8)
      : [],
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const authClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claims, error: claimsError } = await authClient.auth.getClaims(
      authHeader.replace("Bearer ", ""),
    );
    if (claimsError || !claims?.claims?.sub) return json({ error: "Unauthorized" }, 401);
    const userId = claims.claims.sub as string;

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return json({ error: "Invalid request", fields: parsed.error.flatten().fieldErrors }, 400);
    }
    const { usernameA, usernameB } = parsed.data;
    const env = parsed.data.environment === "sandbox" ? "sandbox" : "live";

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const [{ data: liveRole }, { data: envRole }] = await Promise.all([
      admin.rpc("get_effective_role", { _user_id: userId, _env: "live" }),
      admin.rpc("get_effective_role", { _user_id: userId, _env: env }),
    ]);
    const isPro = [liveRole, envRole].some((r) => r === "pro" || r === "pro_recruiter");
    if (!isPro) return json({ error: "Pro plan required for comparison." }, 403);

    const latestResult = async (username: string) => {
      const normalized = username.toLowerCase();
      const pattern = username.replace(/([\\%_])/g, "\\$1");
      const base = () =>
        admin
          .from("analysis_jobs")
          .select("username, result")
          .eq("status", "complete")
          .ilike("username", pattern)
          .not("result", "is", null)
          .order("completed_at", { ascending: false })
          .limit(1);
      let { data } = await base().eq("user_id", userId).maybeSingle();
      if (!data && DEMO_USERNAMES.has(normalized)) {
        ({ data } = await base().is("user_id", null).maybeSingle());
      }
      if (!data || (data.username || "").trim().toLowerCase() !== normalized) return null;
      return data.result;
    };

    const [resultA, resultB] = await Promise.all([latestResult(usernameA), latestResult(usernameB)]);
    if (!resultA || !resultB) {
      return json({ error: "Analysis not found", missing: !resultA ? usernameA : usernameB }, 404);
    }

    const a = toProfile(resultA);
    const b = toProfile(resultB);
    return json({
      a,
      b,
      codexaDelta: Math.abs(a.metrics.codexaIndex - b.metrics.codexaIndex),
    });
  } catch (error) {
    console.error("compare-profiles failed:", error instanceof Error ? error.message : error);
    return json({ error: "Comparison failed" }, 500);
  }
});
