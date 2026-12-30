-- Security and reliability hardening. Safe to run more than once.

-- Customers may edit contact fields only. Roles, VIP state and balances are
-- changed exclusively by verified server-side admin operations/RPCs.
-- Older installations do not yet have the activity column used by the
-- retention dashboard, so create it before granting access to it.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, phone, contact_email, last_seen_at) ON public.profiles TO authenticated;

-- Do not expose legacy plaintext access details through the customer REST API.
REVOKE SELECT ON public.subscriptions FROM authenticated;
GRANT SELECT (id, user_id, product_id, start_date, end_date, status, created_at)
  ON public.subscriptions TO authenticated;

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (char_length(action) BETWEEN 2 AND 100),
  entity_type TEXT NOT NULL CHECK (char_length(entity_type) BETWEEN 2 AND 80),
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.system_error_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  context TEXT NOT NULL CHECK (char_length(context) BETWEEN 2 AND 120),
  error_code TEXT,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON public.admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_errors_created ON public.system_error_events(created_at DESC);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_error_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit_logs, public.system_error_events FROM anon, authenticated;
GRANT SELECT ON public.admin_audit_logs, public.system_error_events TO authenticated;
GRANT ALL ON public.admin_audit_logs, public.system_error_events TO service_role;

DROP POLICY IF EXISTS "Admins read audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins read audit logs" ON public.admin_audit_logs FOR SELECT TO authenticated
  USING (public.is_admin());
DROP POLICY IF EXISTS "Admins read system errors" ON public.system_error_events;
CREATE POLICY "Admins read system errors" ON public.system_error_events FOR SELECT TO authenticated
  USING (public.is_admin());

-- Durable fixed-window limiter used by server actions. Keys are SHA-256 hashes,
-- so phone numbers, emails and IP addresses are never stored in clear text.
CREATE TABLE IF NOT EXISTS public.request_rate_limits (
  bucket_key TEXT NOT NULL,
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1 CHECK (request_count > 0),
  PRIMARY KEY (bucket_key, window_started_at)
);
ALTER TABLE public.request_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.request_rate_limits FROM public, anon, authenticated;
GRANT ALL ON public.request_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_bucket_key TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  bucket_start TIMESTAMPTZ;
  current_count INTEGER;
BEGIN
  IF p_bucket_key IS NULL OR char_length(p_bucket_key) <> 64
     OR p_limit < 1 OR p_limit > 1000
     OR p_window_seconds < 10 OR p_window_seconds > 86400 THEN
    RETURN FALSE;
  END IF;
  bucket_start := to_timestamp(floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds);
  DELETE FROM public.request_rate_limits
    WHERE bucket_key = p_bucket_key
      AND window_started_at < now() - interval '2 days';
  INSERT INTO public.request_rate_limits(bucket_key, window_started_at, request_count)
  VALUES (p_bucket_key, bucket_start, 1)
  ON CONFLICT (bucket_key, window_started_at)
  DO UPDATE SET request_count = public.request_rate_limits.request_count + 1
  RETURNING request_count INTO current_count;
  RETURN current_count <= p_limit;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;

-- Idempotency records prevent duplicate wallet purchases from retries/double taps.
CREATE TABLE IF NOT EXISTS public.wallet_purchase_requests (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idempotency_key UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idempotency_key)
);
ALTER TABLE public.wallet_purchase_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wallet_purchase_requests FROM public, anon, authenticated;
GRANT ALL ON public.wallet_purchase_requests TO service_role;

ALTER TABLE public.pending_orders ADD COLUMN IF NOT EXISTS idempotency_key UUID;
ALTER TABLE public.wallet_deposits ADD COLUMN IF NOT EXISTS idempotency_key UUID;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS source_order_id UUID REFERENCES public.pending_orders(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS pending_orders_user_idempotency_unique
  ON public.pending_orders(user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS wallet_deposits_user_idempotency_unique
  ON public.wallet_deposits(user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_source_order_unique
  ON public.subscriptions(source_order_id) WHERE source_order_id IS NOT NULL;

-- Retire the non-idempotent wallet entry point.
REVOKE EXECUTE ON FUNCTION public.purchase_with_wallet(UUID) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.purchase_with_wallet(p_product_id UUID, p_idempotency_key UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  product_row public.products%ROWTYPE;
  current_balance NUMERIC(12,2);
  existing_subscription_id UUID;
  new_subscription_id UUID;
BEGIN
  IF current_user_id IS NULL THEN RAISE EXCEPTION 'authentication_required'; END IF;
  IF p_idempotency_key IS NULL THEN RAISE EXCEPTION 'idempotency_required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(current_user_id::TEXT || ':' || p_idempotency_key::TEXT, 0));
  SELECT subscription_id INTO existing_subscription_id
    FROM public.wallet_purchase_requests
    WHERE user_id = current_user_id AND idempotency_key = p_idempotency_key;
  IF existing_subscription_id IS NOT NULL THEN RETURN existing_subscription_id; END IF;

  SELECT * INTO product_row FROM public.products WHERE id = p_product_id AND is_available = TRUE;
  IF NOT FOUND THEN RAISE EXCEPTION 'product_unavailable'; END IF;
  SELECT wallet_balance INTO current_balance FROM public.profiles WHERE id = current_user_id FOR UPDATE;
  IF current_balance IS NULL THEN RAISE EXCEPTION 'profile_missing'; END IF;
  IF current_balance < product_row.price THEN RAISE EXCEPTION 'insufficient_balance'; END IF;

  UPDATE public.profiles SET wallet_balance = wallet_balance - product_row.price WHERE id = current_user_id;
  INSERT INTO public.wallet_transactions(user_id, amount, type, description, reference_id)
    VALUES (current_user_id, -product_row.price, 'purchase', 'شراء ' || product_row.name, p_product_id);
  INSERT INTO public.subscriptions(user_id, product_id, start_date, end_date, status)
    VALUES (current_user_id, p_product_id, now(), now() + make_interval(days => product_row.duration_days), 'active')
    RETURNING id INTO new_subscription_id;
  INSERT INTO public.wallet_purchase_requests(user_id, idempotency_key, product_id, subscription_id)
    VALUES (current_user_id, p_idempotency_key, p_product_id, new_subscription_id);
  RETURN new_subscription_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.purchase_with_wallet(UUID, UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.purchase_with_wallet(UUID, UUID) TO authenticated;

-- One locked database transaction confirms the cash order, creates exactly one
-- subscription and applies VIP state. Any failure rolls everything back.
CREATE OR REPLACE FUNCTION public.confirm_pending_order(p_order_id UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $$
DECLARE
  order_row public.pending_orders%ROWTYPE;
  product_row public.products%ROWTYPE;
  existing_subscription_id UUID;
  new_subscription_id UUID;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'admin_required'; END IF;
  SELECT * INTO order_row FROM public.pending_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_found'; END IF;
  SELECT id INTO existing_subscription_id FROM public.subscriptions WHERE source_order_id = p_order_id;
  IF existing_subscription_id IS NOT NULL THEN RETURN existing_subscription_id; END IF;
  IF order_row.status <> 'pending' THEN RAISE EXCEPTION 'order_not_pending'; END IF;
  SELECT * INTO product_row FROM public.products WHERE id = order_row.product_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'product_unavailable'; END IF;

  INSERT INTO public.subscriptions(user_id, product_id, start_date, end_date, status, source_order_id)
    VALUES (order_row.user_id, order_row.product_id, now(), now() + make_interval(days => product_row.duration_days), 'active', p_order_id)
    RETURNING id INTO new_subscription_id;
  UPDATE public.pending_orders SET status = 'confirmed', confirmed_at = now() WHERE id = p_order_id;
  IF product_row.is_vip_membership THEN
    UPDATE public.profiles SET is_vip = TRUE WHERE id = order_row.user_id;
  END IF;
  RETURN new_subscription_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.confirm_pending_order(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.confirm_pending_order(UUID) TO authenticated;

-- Manual activation and VIP promotion are committed together, preventing a
-- partially-created subscription if either write fails.
CREATE OR REPLACE FUNCTION public.admin_create_subscription(
  p_user_id UUID,
  p_product_id UUID,
  p_start_date TIMESTAMPTZ,
  p_end_date TIMESTAMPTZ,
  p_status public.subscription_status DEFAULT 'active'
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $$
DECLARE
  product_is_vip BOOLEAN;
  new_subscription_id UUID;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'admin_required'; END IF;
  IF p_end_date <= p_start_date THEN RAISE EXCEPTION 'invalid_date_range'; END IF;
  SELECT is_vip_membership INTO product_is_vip FROM public.products WHERE id = p_product_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'product_not_found'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN RAISE EXCEPTION 'user_not_found'; END IF;

  INSERT INTO public.subscriptions(user_id, product_id, start_date, end_date, status)
    VALUES (p_user_id, p_product_id, p_start_date, p_end_date, p_status)
    RETURNING id INTO new_subscription_id;
  IF product_is_vip THEN UPDATE public.profiles SET is_vip = TRUE WHERE id = p_user_id; END IF;
  RETURN new_subscription_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_create_subscription(UUID, UUID, TIMESTAMPTZ, TIMESTAMPTZ, public.subscription_status) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_subscription(UUID, UUID, TIMESTAMPTZ, TIMESTAMPTZ, public.subscription_status) TO authenticated;

