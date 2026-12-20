-- 1. Add server-controlled github_verified flag on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS github_verified boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.profiles_guard_github_verified()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    IF NEW.github_verified IS DISTINCT FROM OLD.github_verified THEN
      RAISE EXCEPTION 'Cannot modify github_verified directly' USING ERRCODE = '42501';
    END IF;
    IF NEW.github_username IS DISTINCT FROM OLD.github_username THEN
      NEW.github_verified := false;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_github_verified ON public.profiles;
CREATE TRIGGER trg_profiles_guard_github_verified
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_guard_github_verified();

-- 2. Require verified GitHub ownership before awarding GitHub-linked badges
CREATE OR REPLACE FUNCTION public.check_and_award_badges(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _analysis_count int;
  _has_github text;
  _github_verified boolean := false;
  _distinct_weeks int;
  _user_rank int;
  _top_codexa numeric;
BEGIN
  SELECT COUNT(*) INTO _analysis_count
  FROM public.analysis_usage WHERE user_id = _user_id;

  IF _analysis_count >= 1 THEN
    PERFORM public.award_badge(_user_id, 'first_analysis');
  END IF;
  IF _analysis_count >= 10 THEN
    PERFORM public.award_badge(_user_id, 'ten_analyses');
  END IF;
  IF _analysis_count >= 50 THEN
    PERFORM public.award_badge(_user_id, 'fifty_analyses');
  END IF;

  SELECT COUNT(DISTINCT date_trunc('week', analyzed_at)) INTO _distinct_weeks
  FROM public.analysis_usage
  WHERE user_id = _user_id
    AND analyzed_at > now() - interval '60 days';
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
$$;

REVOKE ALL ON FUNCTION public.check_and_award_badges(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_award_badges(uuid) TO service_role;

-- 3. Scope get_effective_role to caller's own auth.uid() (or service_role)
CREATE OR REPLACE FUNCTION public.get_effective_role(_user_id uuid, _env text DEFAULT 'live'::text)
RETURNS public.app_role
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _role public.app_role;
BEGIN
  IF auth.role() <> 'service_role' AND _user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(
    (
      SELECT CASE WHEN s.product_id = 'pro_recruiter_plan' THEN 'pro_recruiter'::public.app_role
                  ELSE 'pro'::public.app_role END
      FROM public.subscriptions s
      WHERE s.user_id = _user_id
        AND s.environment = _env
        AND (
          (s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
          OR (s.status = 'canceled' AND s.current_period_end > now())
        )
      ORDER BY CASE WHEN s.product_id = 'pro_recruiter_plan' THEN 0 ELSE 1 END,
               s.current_period_end DESC NULLS FIRST
      LIMIT 1
    ),
    'free'::public.app_role
  ) INTO _role;

  RETURN _role;
END;
$$;

REVOKE ALL ON FUNCTION public.get_effective_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_effective_role(uuid, text) TO authenticated, service_role;

-- 4. Scope has_role to caller's own auth.uid() (or service_role)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND (auth.role() = 'service_role' OR _user_id = auth.uid())
  )
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- 5. Scope has_active_subscription to caller's own auth.uid() (or service_role)
CREATE OR REPLACE FUNCTION public.has_active_subscription(user_uuid uuid, check_env text DEFAULT 'live'::text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = user_uuid
      AND environment = check_env
      AND (auth.role() = 'service_role' OR user_uuid = auth.uid())
      AND (
        (status IN ('active', 'trialing') AND (current_period_end IS NULL OR current_period_end > now()))
        OR (status = 'canceled' AND current_period_end > now())
      )
  )
$$;

REVOKE ALL ON FUNCTION public.has_active_subscription(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_active_subscription(uuid, text) TO authenticated, service_role;

-- 6. Scope get_monthly_analysis_count to caller's own auth.uid() (or service_role)
CREATE OR REPLACE FUNCTION public.get_monthly_analysis_count(_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _cnt integer;
BEGIN
  IF auth.role() <> 'service_role' AND _user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*)::integer INTO _cnt
  FROM public.analysis_usage
  WHERE user_id = _user_id
    AND month = to_char(now(), 'YYYY-MM');

  RETURN _cnt;
END;
$$;

REVOKE ALL ON FUNCTION public.get_monthly_analysis_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_monthly_analysis_count(uuid) TO authenticated, service_role;

-- 7. Hide owner_role when profile is private in get_profile_visibility
CREATE OR REPLACE FUNCTION public.get_profile_visibility(_github_username text)
RETURNS TABLE(public_profile boolean, owner_role public.app_role)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.public_profile,
    CASE
      WHEN p.public_profile IS NOT TRUE THEN NULL::public.app_role
      ELSE COALESCE(
        (
          SELECT CASE WHEN s.product_id = 'pro_recruiter_plan' THEN 'pro_recruiter'::public.app_role
                      ELSE 'pro'::public.app_role END
          FROM public.subscriptions s
          WHERE s.user_id = p.id
            AND s.environment IN ('live', 'sandbox')
            AND (
              (s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
              OR (s.status = 'canceled' AND s.current_period_end > now())
            )
          ORDER BY CASE WHEN s.product_id = 'pro_recruiter_plan' THEN 0 ELSE 1 END,
                   s.current_period_end DESC NULLS FIRST
          LIMIT 1
        ),
        'free'::public.app_role
      )
    END AS owner_role
  FROM public.profiles p
  WHERE lower(p.github_username) = lower(_github_username)
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.get_profile_visibility(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_profile_visibility(text) TO anon, authenticated, service_role;

-- 8. Public profile completed analysis lookup (respects private profiles)
CREATE OR REPLACE FUNCTION public.get_public_profile_analysis(_github_username text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT j.result
  FROM public.analysis_jobs j
  WHERE lower(j.username) = lower(_github_username)
    AND j.status = 'complete'
    AND j.result IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE lower(p.github_username) = lower(_github_username)
        AND p.public_profile = false
    )
  ORDER BY j.completed_at DESC NULLS LAST, j.created_at DESC
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.get_public_profile_analysis(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_profile_analysis(text) TO anon, authenticated, service_role;