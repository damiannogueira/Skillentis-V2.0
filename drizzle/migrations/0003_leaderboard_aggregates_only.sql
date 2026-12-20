CREATE OR REPLACE FUNCTION public.leaderboard_counts(_period text, _include_user uuid)
RETURNS TABLE(username text, analysis_count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT min(j.username) AS username, count(*) AS analysis_count
  FROM public.analysis_jobs j
  WHERE j.status = 'complete'
    AND (
      _period = 'all'
      OR (_period = 'week' AND j.completed_at >= now() - interval '7 days')
      OR (_period = 'month' AND j.completed_at >= now() - interval '1 month')
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE lower(p.github_username) = lower(j.username)
        AND p.public_profile = false
        AND (_include_user IS NULL OR p.id <> _include_user)
    )
  GROUP BY lower(j.username)
$$;

REVOKE ALL ON FUNCTION public.leaderboard_counts(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.leaderboard_counts(text, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.get_leaderboard(_period text DEFAULT 'all', _limit integer DEFAULT 50)
RETURNS TABLE(username text, analysis_count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT c.username, c.analysis_count
  FROM public.leaderboard_counts(
    CASE WHEN _period IN ('week', 'month') THEN _period ELSE 'all' END, NULL
  ) c
  ORDER BY c.analysis_count DESC, lower(c.username)
  LIMIT LEAST(GREATEST(COALESCE(_limit, 50), 1), 50)
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text, integer) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_my_leaderboard_rank(_period text DEFAULT 'all')
RETURNS TABLE(user_rank bigint, analysis_count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH me AS (
    SELECT p.id, lower(p.github_username) AS gh
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.github_username IS NOT NULL
      AND length(p.github_username) > 0
  ),
  ranked AS (
    SELECT lower(c.username) AS gh, c.analysis_count,
           row_number() OVER (ORDER BY c.analysis_count DESC, lower(c.username)) AS rn
    FROM public.leaderboard_counts(
      CASE WHEN _period IN ('week', 'month') THEN _period ELSE 'all' END, auth.uid()
    ) c
  )
  SELECT r.rn, r.analysis_count
  FROM ranked r
  JOIN me ON me.gh = r.gh
$$;

REVOKE ALL ON FUNCTION public.get_my_leaderboard_rank(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_leaderboard_rank(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_analysis_stats()
RETURNS TABLE(total bigint, developers bigint, this_week bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT count(*),
         count(DISTINCT j.username),
         count(*) FILTER (WHERE j.completed_at >= now() - interval '7 days')
  FROM public.analysis_jobs j
  WHERE j.status = 'complete'
$$;

REVOKE ALL ON FUNCTION public.get_analysis_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_analysis_stats() TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_completed_analyses() FROM PUBLIC, anon, authenticated;
COMMENT ON FUNCTION public.get_completed_analyses() IS 'DEPRECATED: replaced by get_leaderboard, get_my_leaderboard_rank and get_analysis_stats';