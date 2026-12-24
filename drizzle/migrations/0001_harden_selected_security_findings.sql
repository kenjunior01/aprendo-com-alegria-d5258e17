-- 1. Email queue helpers: server only
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;

-- 2. Admin self-promotion: no longer callable by app users
REVOKE EXECUTE ON FUNCTION public.claim_first_admin() FROM PUBLIC, anon, authenticated;

-- 3. Parent links: created and accepted only by server code after checking the invite code
DROP POLICY IF EXISTS "parents_create_links" ON public.parent_links;
DROP POLICY IF EXISTS "parties_update_links" ON public.parent_links;

-- 4. Classes: students join only through the invite code (server); teachers view/remove only
DROP POLICY IF EXISTS "student_self_join" ON public.class_members;
DROP POLICY IF EXISTS "teacher_manage_members" ON public.class_members;
CREATE POLICY "teacher_view_members" ON public.class_members
  FOR SELECT TO authenticated USING (public.is_class_teacher(class_id));
CREATE POLICY "teacher_remove_members" ON public.class_members
  FOR DELETE TO authenticated USING (public.is_class_teacher(class_id));

-- 5. Parental PIN: hashed, in a table only the server can reach
CREATE TABLE public.parental_pins (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  pin_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.parental_pins TO service_role;
ALTER TABLE public.parental_pins ENABLE ROW LEVEL SECURITY;

INSERT INTO public.parental_pins (user_id, pin_hash)
SELECT id, encode(sha256(convert_to(id::text || ':' || parent_pin, 'UTF8')), 'hex')
FROM public.profiles WHERE parent_pin IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

UPDATE public.profiles SET parent_pin = NULL WHERE parent_pin IS NOT NULL;
COMMENT ON COLUMN public.profiles.parent_pin IS 'DEPRECATED: replaced by public.parental_pins.pin_hash (server-only)';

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
    ELSE
      NEW.daily_limit_min := NULL;
      NEW.bedtime_hour := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_protect_parental_controls
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_parental_controls();

-- 6. Practice sessions: sane bounds on self-reported results
DROP POLICY IF EXISTS "users_insert_own_sessions" ON public.practice_sessions;
CREATE POLICY "users_insert_own_sessions" ON public.practice_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND total BETWEEN 0 AND 100
    AND correct BETWEEN 0 AND total
    AND duration_seconds BETWEEN 0 AND 7200
    AND xp_earned BETWEEN 0 AND 500
    AND coins_earned BETWEEN 0 AND 200
  );

-- 7. League invite codes: longer and unpredictable
ALTER TABLE public.leagues
  ALTER COLUMN invite_code SET DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));