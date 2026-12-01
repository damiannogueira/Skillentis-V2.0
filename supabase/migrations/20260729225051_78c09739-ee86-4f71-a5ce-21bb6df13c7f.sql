ALTER TABLE public.analysis_usage ADD COLUMN IF NOT EXISTS hidden BOOLEAN NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "Users can delete own usage" ON public.analysis_usage;

CREATE OR REPLACE FUNCTION public.analysis_usage_only_hidden_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.username_analyzed IS DISTINCT FROM OLD.username_analyzed
     OR NEW.month IS DISTINCT FROM OLD.month
     OR NEW.analyzed_at IS DISTINCT FROM OLD.analyzed_at THEN
    RAISE EXCEPTION 'Only the hidden flag can be updated';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS analysis_usage_only_hidden ON public.analysis_usage;
CREATE TRIGGER analysis_usage_only_hidden
BEFORE UPDATE ON public.analysis_usage
FOR EACH ROW EXECUTE FUNCTION public.analysis_usage_only_hidden_update();

DROP POLICY IF EXISTS "Users can hide own usage" ON public.analysis_usage;
CREATE POLICY "Users can hide own usage"
ON public.analysis_usage
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE ON public.analysis_usage TO authenticated;
GRANT ALL ON public.analysis_usage TO service_role;