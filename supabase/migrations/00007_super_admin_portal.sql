-- ============================================================================
-- BROTHERHOOD NATION — Migration 00007: Super Admin Platform Control
-- Platform-wide monitoring tables and admin management infrastructure
-- ============================================================================

-- 1. PLATFORM AUDIT LOG (system-wide)
-- ============================================================================
CREATE TABLE IF NOT EXISTS admin_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN (
        'organization', 'chapter', 'affiliate', 'member', 'subscription_plan',
        'license_application', 'user_role', 'system'
    )),
    entity_id UUID,
    description TEXT,
    changes JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. PLATFORM METRICS SNAPSHOTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS platform_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
    total_organizations INTEGER DEFAULT 0,
    total_chapters INTEGER DEFAULT 0,
    active_chapters INTEGER DEFAULT 0,
    suspended_chapters INTEGER DEFAULT 0,
    total_members INTEGER DEFAULT 0,
    total_affiliates INTEGER DEFAULT 0,
    total_referrals INTEGER DEFAULT 0,
    total_referral_value NUMERIC DEFAULT 0,
    total_meetings INTEGER DEFAULT 0,
    total_events INTEGER DEFAULT 0,
    total_revenue_cents INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (snapshot_date)
);

-- 3. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_admin_log_admin ON admin_audit_log(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_log_entity ON admin_audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_admin_log_created ON admin_audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_platform_metrics_date ON platform_metrics(snapshot_date);

-- 4. RLS POLICIES
-- ============================================================================
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_metrics ENABLE ROW LEVEL SECURITY;

-- Only platform admins can access admin audit log
CREATE POLICY "aal_admin_select" ON admin_audit_log
  FOR SELECT
  USING (is_platform_admin());

CREATE POLICY "aal_admin_insert" ON admin_audit_log
  FOR INSERT
  WITH CHECK (is_platform_admin());

-- Only platform admins can view platform metrics
CREATE POLICY "pm_admin_select" ON platform_metrics
  FOR SELECT
  USING (is_platform_admin());