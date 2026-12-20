-- Badges: count only analyses that actually completed.
CREATE OR REPLACE FUNCTION public.check_and_award_badges(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _analysis_count int;
  _has_github text;
  _github_verified boolean := false;
  _distinct_weeks int;
  _user_rank int;
  _top_codexa numeric;
BEGIN
  SELECT COUNT(*) INTO _analysis_count
  FROM public.analysis_usage u
  WHERE u.user_id = _user_id
    AND EXISTS (
      SELECT 1 FROM public.analysis_jobs j
      WHERE j.user_id = u.user_id
        AND j.status = 'complete'
        AND lower(j.username) = lower(u.username_analyzed)
    );

  IF _analysis_count >= 1 THEN
    PERFORM public.award_badge(_user_id, 'first_analysis');
  END IF;
  IF _analysis_count >= 10 THEN
    PERFORM public.award_badge(_user_id, 'ten_analyses');
  END IF;
  IF _analysis_count >= 50 THEN
    PERFORM public.award_badge(_user_id, 'fifty_analyses');
  END IF;

  SELECT COUNT(DISTINCT date_trunc('week', u.analyzed_at)) INTO _distinct_weeks
  FROM public.analysis_usage u
  WHERE u.user_id = _user_id
    AND u.analyzed_at > now() - interval '60 days'
    AND EXISTS (
      SELECT 1 FROM public.analysis_jobs j
      WHERE j.user_id = u.user_id
        AND j.status = 'complete'
        AND lower(j.username) = lower(u.username_analyzed)
    );
  IF _distinct_weeks >= 4 THEN
    PERFORM public.award_badge(_user_id, 'weekly_streak');
  END IF;

  SELECT github_username, github_verified INTO _has_github, _github_verified
  FROM public.profiles WHERE id = _user_id;

  IF _github_verified IS TRUE AND _has_github IS NOT NULL AND length(_has_github) > 0 THEN
    PERFORM public.award_badge(_user_id, 'github_connected');

    WITH ranking AS (
      SELECT username, COUNT(*) AS cnt,
             RANK() OVER (ORDER BY COUNT(*) DESC) AS rnk
      FROM public.analysis_jobs
      WHERE status = 'complete'
      GROUP BY username
    )
    SELECT rnk INTO _user_rank FROM ranking WHERE lower(username) = lower(_has_github);

    IF _user_rank IS NOT NULL THEN
      IF _user_rank <= 10 THEN PERFORM public.award_badge(_user_id, 'top_10'); END IF;
      IF _user_rank <= 3  THEN PERFORM public.award_badge(_user_id, 'top_3'); END IF;
      IF _user_rank = 1   THEN PERFORM public.award_badge(_user_id, 'top_1'); END IF;
    END IF;

    SELECT (result->'metrics'->>'codexaIndex')::numeric INTO _top_codexa
    FROM public.analysis_jobs
    WHERE lower(username) = lower(_has_github) AND status = 'complete'
    ORDER BY completed_at DESC NULLS LAST
    LIMIT 1;
    IF _top_codexa IS NOT NULL AND _top_codexa >= 70 THEN
      PERFORM public.award_badge(_user_id, 'codexa_70');
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.analysis_jobs
      WHERE lower(username) = lower(_has_github) AND status = 'complete'
        AND (result->>'yearsActive')::int >= 5
    ) THEN
      PERFORM public.award_badge(_user_id, 'veteran');
    END IF;
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.check_and_award_badges(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_award_badges(uuid) TO service_role;

-- Award badges when an analysis finishes, never when it is merely requested.
CREATE OR REPLACE FUNCTION public.trg_check_badges_on_job_complete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  BEGIN
    PERFORM public.check_and_award_badges(NEW.user_id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'badge check failed for %: %', NEW.user_id, SQLERRM;
  END;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.trg_check_badges_on_job_complete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS check_badges_on_analysis_usage ON public.analysis_usage;
DROP TRIGGER IF EXISTS check_badges_on_job_complete ON public.analysis_jobs;
CREATE TRIGGER check_badges_on_job_complete
AFTER UPDATE OF status ON public.analysis_jobs
FOR EACH ROW
WHEN (NEW.status = 'complete' AND OLD.status IS DISTINCT FROM 'complete' AND NEW.user_id IS NOT NULL)
EXECUTE FUNCTION public.trg_check_badges_on_job_complete();

-- Privacy follows the person, not only the username currently on their profile:
-- analyses run by someone whose profile is private stay out of public output
-- even after they change their GitHub username.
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
      WHERE p.public_profile = false
        AND (lower(p.github_username) = lower(j.username) OR p.id = j.user_id)
        AND (_include_user IS NULL OR p.id <> _include_user)
    )
  GROUP BY lower(j.username)
$$;

REVOKE ALL ON FUNCTION public.leaderboard_counts(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.leaderboard_counts(text, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.get_public_profile_analysis(_github_username text)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT j.result
  FROM public.analysis_jobs j
  WHERE lower(j.username) = lower(_github_username)
    AND j.status = 'complete'
    AND j.result IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.public_profile = false
        AND (lower(p.github_username) = lower(_github_username) OR p.id = j.user_id)
    )
  ORDER BY j.completed_at DESC NULLS LAST, j.created_at DESC
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.get_public_profile_analysis(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_profile_analysis(text) TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.trg_check_badges_on_usage();