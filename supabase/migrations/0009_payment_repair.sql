-- Idempotent repair for Vodafone Cash orders and wallet payments.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_available BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS wallet_balance NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (wallet_balance >= 0);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pending_order_status') THEN
    CREATE TYPE public.pending_order_status AS ENUM ('pending', 'confirmed', 'rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'wallet_deposit_status') THEN
    CREATE TYPE public.wallet_deposit_status AS ENUM ('pending', 'confirmed', 'rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'wallet_transaction_type') THEN
    CREATE TYPE public.wallet_transaction_type AS ENUM ('deposit', 'bonus', 'purchase', 'refund', 'adjustment');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.pending_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  payer_phone TEXT NOT NULL CHECK (char_length(payer_phone) BETWEEN 8 AND 20),
  amount_paid NUMERIC(12,2) NOT NULL CHECK (amount_paid > 0),
  status public.pending_order_status NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wallet_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  phone_last4 TEXT NOT NULL CHECK (phone_last4 ~ '^[0-9]{4}$'),
  status public.wallet_deposit_status NOT NULL DEFAULT 'pending',
  bonus_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  admin_note TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  type public.wallet_transaction_type NOT NULL,
  description TEXT NOT NULL,
  reference_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pending_orders_status_created ON public.pending_orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_deposits_status_created ON public.wallet_deposits(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user_created ON public.wallet_transactions(user_id, created_at DESC);

ALTER TABLE public.pending_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pending_orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wallet_deposits TO authenticated;
GRANT SELECT ON public.wallet_transactions TO authenticated;

DROP POLICY IF EXISTS "Users read own pending orders" ON public.pending_orders;
CREATE POLICY "Users read own pending orders" ON public.pending_orders FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Users create their own pending orders" ON public.pending_orders;
CREATE POLICY "Users create their own pending orders" ON public.pending_orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins manage pending orders" ON public.pending_orders;
CREATE POLICY "Admins manage pending orders" ON public.pending_orders FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users read own deposits" ON public.wallet_deposits;
CREATE POLICY "Users read own deposits" ON public.wallet_deposits FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Users create own deposits" ON public.wallet_deposits;
CREATE POLICY "Users create own deposits" ON public.wallet_deposits FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins manage deposits" ON public.wallet_deposits;
CREATE POLICY "Admins manage deposits" ON public.wallet_deposits FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users read own wallet transactions" ON public.wallet_transactions;
CREATE POLICY "Users read own wallet transactions" ON public.wallet_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Admins manage wallet transactions" ON public.wallet_transactions;
CREATE POLICY "Admins manage wallet transactions" ON public.wallet_transactions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.purchase_with_wallet(p_product_id UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  product_row public.products%ROWTYPE;
  current_balance NUMERIC(12,2);
  new_subscription_id UUID;
BEGIN
  IF current_user_id IS NULL THEN RAISE EXCEPTION 'authentication_required'; END IF;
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
  RETURN new_subscription_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.purchase_with_wallet(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_with_wallet(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.confirm_wallet_deposit(p_deposit_id UUID)
RETURNS NUMERIC LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $$
DECLARE
  deposit_row public.wallet_deposits%ROWTYPE;
  calculated_bonus NUMERIC(12,2);
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'admin_required'; END IF;
  SELECT * INTO deposit_row FROM public.wallet_deposits WHERE id = p_deposit_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'deposit_not_pending'; END IF;
  calculated_bonus := CASE WHEN deposit_row.amount >= 1000 THEN 75 WHEN deposit_row.amount >= 500 THEN 25 ELSE 0 END;
  UPDATE public.wallet_deposits SET status = 'confirmed', bonus_amount = calculated_bonus, reviewed_at = now() WHERE id = p_deposit_id;
  UPDATE public.profiles SET wallet_balance = wallet_balance + deposit_row.amount + calculated_bonus WHERE id = deposit_row.user_id;
  INSERT INTO public.wallet_transactions(user_id, amount, type, description, reference_id) VALUES (deposit_row.user_id, deposit_row.amount, 'deposit', 'إيداع رصيد مؤكد', p_deposit_id);
  IF calculated_bonus > 0 THEN
    INSERT INTO public.wallet_transactions(user_id, amount, type, description, reference_id) VALUES (deposit_row.user_id, calculated_bonus, 'bonus', 'مكافأة شحن المحفظة', p_deposit_id);
  END IF;
  RETURN deposit_row.amount + calculated_bonus;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.confirm_wallet_deposit(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_wallet_deposit(UUID) TO authenticated;
