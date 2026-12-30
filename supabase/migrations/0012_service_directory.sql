-- Uses the existing site_settings admin-only write policy.
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS service_directory JSONB;

INSERT INTO public.site_settings (id) VALUES ('main')
ON CONFLICT (id) DO NOTHING;
