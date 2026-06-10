-- ============================================================================
-- BROTHERHOOD NATION — Migration 00005: Stripe Payment & Subscription System
-- Handles chapter licensing fees (affiliates) and member dues (members)
-- with webhook-driven lifecycle management
-- ============================================================================

-- 1. SUBSCRIPTION PLANS (product catalog)
-- ============================================================================
CREATE TABLE IF NOT EXISTS subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    plan_type TEXT NOT NULL CHECK (plan_type IN ('chapter_license', 'member_dues')),
    stripe_price_id TEXT UNIQUE NOT NULL,
    stripe_product_id TEXT NOT NULL,
    amount INTEGER NOT NULL, -- in cents
    currency TEXT DEFAULT 'usd',
    interval TEXT NOT NULL CHECK (interval IN ('month', 'year')),
    trial_days INTEGER DEFAULT 0,
    features JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. CHAPTER SUBSCRIPTIONS (affiliate licensing)
-- ============================================================================
CREATE TABLE IF NOT EXISTS chapter_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    affiliate_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES subscription_plans(id) ON DELETE SET NULL,
    stripe_subscription_id TEXT UNIQUE,
    stripe_customer_id TEXT,
    status TEXT NOT NULL DEFAULT 'incomplete'
        CHECK (status IN ('incomplete', 'active', 'past_due', 'canceled', 'unpaid', 'trialing')),
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    trial_end TIMESTAMPTZ,
    canceled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. MEMBER SUBSCRIPTIONS (individual member dues)
-- ============================================================================
CREATE TABLE IF NOT EXISTS member_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES subscription_plans(id) ON DELETE SET NULL,
    stripe_subscription_id TEXT UNIQUE,
    stripe_customer_id TEXT,
    status TEXT NOT NULL DEFAULT 'incomplete'
        CHECK (status IN ('incomplete', 'active', 'past_due', 'canceled', 'unpaid', 'trialing')),
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    trial_end TIMESTAMPTZ,
    canceled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. PAYMENT TRANSACTIONS (audit log)
-- ============================================================================
CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stripe_event_id TEXT UNIQUE,
    stripe_invoice_id TEXT,
    stripe_payment_intent_id TEXT,
    subscription_type TEXT CHECK (subscription_type IN ('chapter_license', 'member_dues')),
    subscription_id UUID,
    chapter_id UUID REFERENCES chapters(id) ON DELETE SET NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    amount INTEGER NOT NULL,
    currency TEXT DEFAULT 'usd',
    status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed', 'refunded', 'pending')),
    stripe_raw JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. STRIPE CUSTOMER MAPPING
-- ============================================================================
CREATE TABLE IF NOT EXISTS stripe_customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    stripe_customer_id TEXT UNIQUE NOT NULL,
    email TEXT,
    name TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, stripe_customer_id)
);

-- 6. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_chapter_subs_chapter ON chapter_subscriptions(chapter_id);
CREATE INDEX IF NOT EXISTS idx_chapter_subs_affiliate ON chapter_subscriptions(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_chapter_subs_stripe ON chapter_subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_chapter_subs_status ON chapter_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_member_subs_member ON member_subscriptions(member_id);
CREATE INDEX IF NOT EXISTS idx_member_subs_chapter ON member_subscriptions(chapter_id);
CREATE INDEX IF NOT EXISTS idx_member_subs_stripe ON member_subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_member_subs_status ON member_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_payment_tx_chapter ON payment_transactions(chapter_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_user ON payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_stripe ON payment_transactions(stripe_event_id);
CREATE INDEX IF NOT EXISTS idx_stripe_customers_user ON stripe_customers(user_id);

-- 7. RLS POLICIES
-- ============================================================================
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapter_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE stripe_customers ENABLE ROW LEVEL SECURITY;

-- Subscription plans: visible to everyone (read-only)
CREATE POLICY "sp_select_policy" ON subscription_plans
  FOR SELECT
  USING (true);

-- Only platform admin can manage plans
CREATE POLICY "sp_insert_policy" ON subscription_plans
  FOR INSERT
  WITH CHECK (is_platform_admin());

CREATE POLICY "sp_update_policy" ON subscription_plans
  FOR UPDATE
  USING (is_platform_admin())
  WITH CHECK (is_platform_admin());

-- Chapter subscriptions: affiliate sees their own, admin sees all
CREATE POLICY "cs_select_policy" ON chapter_subscriptions
  FOR SELECT
  USING (
    is_platform_admin()
    OR affiliate_id = auth.uid()
  );

CREATE POLICY "cs_insert_policy" ON chapter_subscriptions
  FOR INSERT
  WITH CHECK (
    affiliate_id = auth.uid()
    OR is_platform_admin()
  );

CREATE POLICY "cs_update_policy" ON chapter_subscriptions
  FOR UPDATE
  USING (is_platform_admin())
  WITH CHECK (is_platform_admin());

-- Member subscriptions: member sees their own, chapter leaders see chapter subs
CREATE POLICY "ms_select_policy" ON member_subscriptions
  FOR SELECT
  USING (
    is_platform_admin()
    OR member_id = auth.uid()
    OR chapter_id = ANY(get_user_chapter_ids())
  );

CREATE POLICY "ms_insert_policy" ON member_subscriptions
  FOR INSERT
  WITH CHECK (member_id = auth.uid());

CREATE POLICY "ms_update_policy" ON member_subscriptions
  FOR UPDATE
  USING (is_platform_admin())
  WITH CHECK (is_platform_admin());

-- Payment transactions: user sees their own, admin sees all
CREATE POLICY "pt_select_policy" ON payment_transactions
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
  );

-- Stripe customers: user sees their own
CREATE POLICY "sc_select_policy" ON stripe_customers
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
  );

CREATE POLICY "sc_insert_policy" ON stripe_customers
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- 8. WEBHOOK HANDLER FUNCTION
-- ============================================================================
-- Handles Stripe webhook events to update subscription and chapter status
CREATE OR REPLACE FUNCTION handle_stripe_webhook()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_subscription_type TEXT;
  v_subscription_id UUID;
  v_chapter_id UUID;
  v_user_id UUID;
  v_new_status TEXT;
BEGIN
  -- This function is called from the edge function after validation.
  -- The edge function passes the parsed webhook data as a JSON payload.
  -- Logic is handled in the Edge Function, this is for DB-level side effects.
  RETURN NEW;
END;
$$;

-- 9. TRIGGER: Update chapter status when subscription changes
-- ============================================================================
-- Note: This is handled by the Stripe webhook Edge Function for flexibility.
-- The edge function will update chapter status and member access as needed.