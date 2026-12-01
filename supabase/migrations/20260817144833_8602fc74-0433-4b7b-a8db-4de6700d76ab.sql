DROP POLICY IF EXISTS "Users can insert own usage" ON public.analysis_usage;
DROP POLICY IF EXISTS "Users can delete own usage" ON public.analysis_usage;
REVOKE INSERT, DELETE ON public.analysis_usage FROM authenticated;
REVOKE INSERT, DELETE ON public.analysis_usage FROM anon;
GRANT SELECT, UPDATE ON public.analysis_usage TO authenticated;
GRANT ALL ON public.analysis_usage TO service_role;