CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN coalesce(_user_id = auth.uid(), false)
      OR coalesce(auth.role(), '') NOT IN ('anon', 'authenticated')
    THEN EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    )
    ELSE false
  END
$$;

CREATE OR REPLACE FUNCTION public.has_active_subscription(user_uuid uuid, check_env text DEFAULT 'live'::text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN coalesce(user_uuid = auth.uid(), false)
      OR coalesce(auth.role(), '') NOT IN ('anon', 'authenticated')
    THEN (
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
    ELSE false
  END
$$;