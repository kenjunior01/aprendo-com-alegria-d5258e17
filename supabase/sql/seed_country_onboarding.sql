-- Seed: onboarding por país — Reino Unido (primeira região de lançamento)
-- Aplica após a migration 20261224140000_country_onboarding.sql

INSERT INTO public.country_onboarding
  (country_code, country_name, current_step, progress_percentage, wizard_data, is_activated, activated_at, started_by)
VALUES (
  'GB', 'United Kingdom', 'completed', 100,
  '{
    "strategy": "launch_region_default",
    "language": "en-GB",
    "currency": "GBP",
    "timezone": "Europe/London",
    "regulator": "NHS England / CQC / MHRA",
    "emergency_numbers": { "primary": "999", "secondary": "NHS 111" },
    "region_detect": { "provider": "geojs", "fallback": "GB", "only_switch_if_data": true },
    "payments": ["stripe", "apple_pay", "paypal_uk"],
    "notes": "Primeira região de lançamento. Deteção por IP só aplica países com dados; escolha manual tem sempre prioridade."
  }'::jsonb,
  true, now(), NULL
)
ON CONFLICT (country_code) DO UPDATE SET
  current_step = 'completed',
  progress_percentage = 100,
  wizard_data = EXCLUDED.wizard_data,
  is_activated = true,
  activated_at = COALESCE(public.country_onboarding.activated_at, now()),
  updated_at = now();

-- Exemplo: Portugal (base, ainda em progresso)
INSERT INTO public.country_onboarding
  (country_code, country_name, current_step, progress_percentage, wizard_data, is_activated, activated_at, started_by)
VALUES (
  'PT', 'Portugal', 'in_progress', 60,
  '{
    "strategy": "launch_region_default",
    "language": "pt-PT",
    "currency": "EUR",
    "timezone": "Europe/Lisbon",
    "regulator": "DGE / Ministério da Educação",
    "emergency_numbers": { "primary": "112", "secondary": "SNS 24" },
    "region_detect": { "provider": "geojs", "fallback": "PT", "only_switch_if_data": true },
    "payments": ["stripe", "mbway", "multibanco", "paypal"],
    "notes": "Região base — currículo alinhado com as Aprendizagens Essenciais."
  }'::jsonb,
  false, NULL, NULL
)
ON CONFLICT (country_code) DO UPDATE SET
  current_step = EXCLUDED.current_step,
  progress_percentage = EXCLUDED.progress_percentage,
  wizard_data = EXCLUDED.wizard_data,
  is_activated = EXCLUDED.is_activated,
  updated_at = now();
