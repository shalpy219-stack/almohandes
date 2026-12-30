-- Homepage marketing, social proof and featured products.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS featured_rank INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  customer_base INTEGER NOT NULL DEFAULT 700 CHECK (customer_base >= 0),
  rating_base_count INTEGER NOT NULL DEFAULT 250 CHECK (rating_base_count >= 0),
  rating_base_average NUMERIC(2,1) NOT NULL DEFAULT 4.8 CHECK (rating_base_average BETWEEN 0 AND 5),
  featured_mode TEXT NOT NULL DEFAULT 'manual' CHECK (featured_mode IN ('auto', 'manual')),
  trust_wall_layout TEXT NOT NULL DEFAULT 'grid' CHECK (trust_wall_layout IN ('grid', 'slider')),
  trust_wall_limit INTEGER NOT NULL DEFAULT 9 CHECK (trust_wall_limit BETWEEN 1 AND 30),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trust_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url TEXT NOT NULL,
  storage_path TEXT,
  category TEXT NOT NULL DEFAULT 'testimonial' CHECK (category IN ('testimonial', 'payment')),
  alt_text TEXT NOT NULL DEFAULT 'تجربة عميل مع منصة المهندس',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_benefits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_key TEXT NOT NULL DEFAULT 'shield',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO public.site_settings (id) VALUES ('main') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.site_benefits (title, description, icon_key, sort_order) VALUES
  ('تفعيل سريع', 'متابعة شخصية حتى استلام وتفعيل اشتراكك.', 'zap', 1),
  ('دعم فني متواصل', 'نحن معك قبل الشراء وبعده لحل أي مشكلة.', 'headphones', 2),
  ('ضمان واضح', 'مدة الضمان مكتوبة قبل الشراء بدون أي مفاجآت.', 'shield', 3),
  ('باقات موفرة', 'اجمع خدماتك المفضلة ووفر حتى 15٪ فورًا.', 'boxes', 4)
ON CONFLICT DO NOTHING;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_benefits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reads site settings" ON public.site_settings;
CREATE POLICY "Public reads site settings" ON public.site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public reads published reviews" ON public.product_reviews;
CREATE POLICY "Public reads published reviews" ON public.product_reviews FOR SELECT USING (is_published);
DROP POLICY IF EXISTS "Public reads visible trust media" ON public.trust_media;
CREATE POLICY "Public reads visible trust media" ON public.trust_media FOR SELECT USING (is_visible);
DROP POLICY IF EXISTS "Public reads visible benefits" ON public.site_benefits;
CREATE POLICY "Public reads visible benefits" ON public.site_benefits FOR SELECT USING (is_visible);

DROP POLICY IF EXISTS "Admins manage site settings" ON public.site_settings;
CREATE POLICY "Admins manage site settings" ON public.site_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage reviews" ON public.product_reviews;
CREATE POLICY "Admins manage reviews" ON public.product_reviews FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage trust media" ON public.trust_media;
CREATE POLICY "Admins manage trust media" ON public.trust_media FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage benefits" ON public.site_benefits;
CREATE POLICY "Admins manage benefits" ON public.site_benefits FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('trust-wall', 'trust-wall', TRUE, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = TRUE;
DROP POLICY IF EXISTS "Public reads trust wall files" ON storage.objects;
CREATE POLICY "Public reads trust wall files" ON storage.objects FOR SELECT USING (bucket_id = 'trust-wall');
DROP POLICY IF EXISTS "Admins upload trust wall files" ON storage.objects;
CREATE POLICY "Admins upload trust wall files" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'trust-wall' AND public.is_admin());
DROP POLICY IF EXISTS "Admins update trust wall files" ON storage.objects;
CREATE POLICY "Admins update trust wall files" ON storage.objects FOR UPDATE USING (bucket_id = 'trust-wall' AND public.is_admin());
DROP POLICY IF EXISTS "Admins delete trust wall files" ON storage.objects;
CREATE POLICY "Admins delete trust wall files" ON storage.objects FOR DELETE USING (bucket_id = 'trust-wall' AND public.is_admin());

CREATE OR REPLACE FUNCTION public.get_public_trust_metrics()
RETURNS TABLE(customers BIGINT, monthly_activations BIGINT, rating NUMERIC, review_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    s.customer_base + (SELECT count(*) FROM public.profiles WHERE role <> 'admin'),
    (SELECT count(*) FROM public.subscriptions WHERE start_date >= date_trunc('month', now())),
    CASE WHEN count(r.id) = 0 THEN s.rating_base_average
      ELSE round(((s.rating_base_average * s.rating_base_count) + sum(r.rating)) / (s.rating_base_count + count(r.id)), 1) END,
    s.rating_base_count + count(r.id)
  FROM public.site_settings s
  LEFT JOIN public.product_reviews r ON r.is_published = TRUE
  WHERE s.id = 'main'
  GROUP BY s.customer_base, s.rating_base_count, s.rating_base_average;
$$;
GRANT EXECUTE ON FUNCTION public.get_public_trust_metrics() TO anon, authenticated;
