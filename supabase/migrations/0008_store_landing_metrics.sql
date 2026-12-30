-- Dedicated store and manually controlled completed-subscription metric.
ALTER TABLE public.site_settings
ADD COLUMN IF NOT EXISTS subscription_base INTEGER NOT NULL DEFAULT 1000
CHECK (subscription_base >= 0);

CREATE OR REPLACE FUNCTION public.get_public_trust_metrics()
RETURNS TABLE(customers BIGINT, monthly_activations BIGINT, rating NUMERIC, review_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    s.customer_base + (SELECT count(*) FROM public.profiles WHERE role <> 'admin'),
    s.subscription_base + (SELECT count(*) FROM public.subscriptions),
    CASE WHEN count(r.id) = 0 THEN s.rating_base_average
      ELSE round(((s.rating_base_average * s.rating_base_count) + sum(r.rating)) / (s.rating_base_count + count(r.id)), 1) END,
    s.rating_base_count + count(r.id)
  FROM public.site_settings s
  LEFT JOIN public.product_reviews r ON r.is_published = TRUE
  WHERE s.id = 'main'
  GROUP BY s.customer_base, s.subscription_base, s.rating_base_count, s.rating_base_average;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_trust_metrics() TO anon, authenticated;
