-- 1. Email queue helpers: pin search_path (bodies already schema-qualify pgmq.*)
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = '';
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = '';
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = '';
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = '';

-- 2. Role / subscription checks: app users can only ask about themselves
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
      _user_id = auth.uid()
      OR coalesce(auth.role(), '') NOT IN ('anon', 'authenticated')
    )
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    )
$$;

CREATE OR REPLACE FUNCTION public.has_active_subscription(user_uuid uuid, check_env text DEFAULT 'live'::text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
      user_uuid = auth.uid()
      OR coalesce(auth.role(), '') NOT IN ('anon', 'authenticated')
    )
    AND (
      public.has_role(user_uuid, 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = user_uuid AND trial_until IS NOT NULL AND trial_until > now()
      )
      OR EXISTS (
        SELECT 1 FROM public.subscriptions
        WHERE user_id = user_uuid
          AND environment = check_env
          AND (
            (status IN ('active', 'trialing') AND (current_period_end IS NULL OR current_period_end > now()))
            OR (status = 'canceled' AND current_period_end > now())
            OR (status IN ('past_due', 'unpaid') AND current_period_end > (now() - interval '7 days'))
          )
      )
    )
$$;

-- 3. Audit log: written only by the audit triggers
DROP POLICY IF EXISTS "Authenticated insert audit" ON public.audit_log;

-- 4. Leagues: created, joined and scored only by server code
DROP POLICY IF EXISTS "auth create leagues" ON public.leagues;
DROP POLICY IF EXISTS "users join league" ON public.league_members;
DROP POLICY IF EXISTS "users update own score" ON public.league_members;

-- 5. Infinite challenge scores: inserted only by the validating server function
DROP POLICY IF EXISTS "Users insert own scores" ON public.infinite_scores;

-- 6. Challenges and friendships: written only by server code after its checks
DROP POLICY IF EXISTS "create_own_challenge" ON public.challenges;
DROP POLICY IF EXISTS "update_own_challenge" ON public.challenges;
DROP POLICY IF EXISTS "update_own_friendships" ON public.friendships;

-- 7. Classes: only the school owner may place a class in a school
DROP POLICY IF EXISTS "teacher_manage_classes" ON public.classes;
CREATE POLICY "teacher_manage_classes" ON public.classes
  FOR ALL TO authenticated
  USING ((teacher_id = auth.uid()) OR public.is_school_owner(school_id))
  WITH CHECK (public.is_school_owner(school_id));

-- 8. Junior cloud saves: unused parent read path removed
DROP POLICY IF EXISTS "Linked parents view child junior cloud" ON public.junior_cloud;

-- 9. Profiles: server-owned fields cannot be changed by the profile's own user
CREATE OR REPLACE FUNCTION public.protect_parental_controls()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.parent_pin := NULL;
  IF auth.uid() IS NOT NULL AND auth.uid() = NEW.id THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.daily_limit_min := OLD.daily_limit_min;
      NEW.bedtime_hour := OLD.bedtime_hour;
      NEW.created_at := OLD.created_at;
      IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
        NEW.is_premium := OLD.is_premium;
        NEW.trial_until := OLD.trial_until;
      END IF;
    ELSE
      NEW.daily_limit_min := NULL;
      NEW.bedtime_hour := NULL;
      NEW.created_at := now();
      NEW.is_premium := false;
      NEW.trial_until := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;