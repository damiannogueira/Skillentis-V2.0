DROP POLICY IF EXISTS "Public read access" ON public.analysis_jobs;
CREATE POLICY "Users read own jobs" ON public.analysis_jobs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Read demo jobs" ON public.analysis_jobs FOR SELECT TO anon, authenticated USING (user_id IS NULL AND lower(username) = 'torvalds');

CREATE OR REPLACE FUNCTION public.get_completed_analyses()
RETURNS TABLE(username text, completed_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT username, completed_at FROM public.analysis_jobs WHERE status = 'complete'
$$;
GRANT EXECUTE ON FUNCTION public.get_completed_analyses() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_profile_public(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT public_profile FROM public.profiles WHERE id = _user_id), false)
$$;
GRANT EXECUTE ON FUNCTION public.is_profile_public(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "User badges public read" ON public.user_badges;
CREATE POLICY "Read own or public profile badges" ON public.user_badges FOR SELECT TO anon, authenticated
USING (auth.uid() = user_id OR public.is_profile_public(user_id));