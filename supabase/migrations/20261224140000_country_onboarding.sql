-- Onboarding por país — wizard de lançamento regional (P2 da auditoria).
-- 1) country_onboarding — estado do wizard de cada país (PT, GB, BR, MZ, AO, CV, ST, GW)
-- 2) RLS: leitura pública, escrita apenas admin/service_role
-- 3) Trigger de updated_at automático

CREATE TABLE IF NOT EXISTS public.country_onboarding (
  country_code TEXT PRIMARY KEY CHECK (char_length(country_code) = 2),
  country_name TEXT NOT NULL CHECK (char_length(country_name) BETWEEN 2 AND 80),
  current_step TEXT NOT NULL DEFAULT 'pending' CHECK (current_step IN ('pending', 'in_progress', 'completed')),
  progress_percentage INT NOT NULL DEFAULT 0 CHECK (progress_percentage BETWEEN 0 AND 100),
  wizard_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_activated BOOLEAN NOT NULL DEFAULT false,
  activated_at TIMESTAMPTZ,
  started_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS: qualquer visitante lê; só admin/service_role escreve
ALTER TABLE public.country_onboarding ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone_can_read_country_onboarding" ON public.country_onboarding;
CREATE POLICY "anyone_can_read_country_onboarding" ON public.country_onboarding
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "admin_can_manage_country_onboarding" ON public.country_onboarding;
CREATE POLICY "admin_can_manage_country_onboarding" ON public.country_onboarding
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- updated_at automático
CREATE OR REPLACE FUNCTION public.set_country_onboarding_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS country_onboarding_touch ON public.country_onboarding;
CREATE TRIGGER country_onboarding_touch
  BEFORE UPDATE ON public.country_onboarding
  FOR EACH ROW EXECUTE FUNCTION public.set_country_onboarding_updated_at();
