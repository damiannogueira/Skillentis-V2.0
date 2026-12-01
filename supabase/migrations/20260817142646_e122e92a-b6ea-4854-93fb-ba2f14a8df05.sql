CREATE OR REPLACE FUNCTION public.get_effective_role(_user_id uuid, _env text DEFAULT 'live')
RETURNS app_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(
    (
      SELECT CASE WHEN s.product_id = 'pro_recruiter_plan' THEN 'pro_recruiter'::app_role
                  ELSE 'pro'::app_role END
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
    'free'::app_role
  );
$$;

REVOKE ALL ON FUNCTION public.get_effective_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_effective_role(uuid, text) TO authenticated, service_role;

-- Public profile visibility should reflect the effective (subscription-derived) plan
CREATE OR REPLACE FUNCTION public.get_profile_visibility(_github_username text)
RETURNS TABLE(public_profile boolean, owner_role app_role)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    p.public_profile,
    GREATEST(
      public.get_effective_role(p.id, 'live')::text,
      public.get_effective_role(p.id, 'sandbox')::text
    )::app_role AS owner_role
  FROM public.profiles p
  WHERE lower(p.github_username) = lower(_github_username)
  LIMIT 1
$$;

-- Reset stale manually-synced plan labels for users without a live subscription row
UPDATE public.user_roles ur
SET role = 'free'
WHERE ur.role <> 'free'
  AND NOT EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = ur.user_id);