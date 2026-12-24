CREATE OR REPLACE FUNCTION public.user_league_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT league_id FROM public.league_members WHERE user_id = auth.uid()
$$;

REVOKE EXECUTE ON FUNCTION public.user_league_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_league_ids() TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS league_members_user_league_idx ON public.league_members (user_id, league_id);

-- leagues
DROP POLICY IF EXISTS "anyone reads leagues" ON public.leagues;
CREATE POLICY "members read their leagues" ON public.leagues
  FOR SELECT TO authenticated
  USING (id IN (SELECT public.user_league_ids()));

-- league_members
DROP POLICY IF EXISTS "anyone reads members" ON public.league_members;
CREATE POLICY "members read league members" ON public.league_members
  FOR SELECT TO authenticated
  USING (league_id IN (SELECT public.user_league_ids()));

-- infinite_scores
DROP POLICY IF EXISTS "Authenticated read scores for ranking" ON public.infinite_scores;
CREATE POLICY "Users read own and linked children scores" ON public.infinite_scores
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR user_id IN (
      SELECT pl.child_id FROM public.parent_links pl
      WHERE pl.parent_id = (SELECT auth.uid()) AND pl.status = 'accepted'
    )
  );

-- content_settings
DROP POLICY IF EXISTS "Anyone reads content settings" ON public.content_settings;
CREATE POLICY "Public reads public content settings" ON public.content_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('subjects', 'games', 'triviaCounts', 'fxTaxas'));