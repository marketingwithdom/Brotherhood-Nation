-- ============================================================================
-- BROTHERHOOD NATION — Migration 00006: Affiliate Management Portal
-- Extends affiliate capabilities with cross-chapter management & reporting
-- ============================================================================

-- 1. EXTEND ORGANIZATIONS TABLE
-- ============================================================================
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS total_chapters INTEGER DEFAULT 0;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS total_members INTEGER DEFAULT 0;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'inactive'
    CHECK (subscription_status IN ('active', 'inactive', 'past_due', 'canceled'));
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 2. EXTEND CHAPTERS TABLE
-- ============================================================================
ALTER TABLE chapters ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE chapters ADD COLUMN IF NOT EXISTS meeting_day TEXT;
ALTER TABLE chapters ADD COLUMN IF NOT EXISTS meeting_time TEXT;
ALTER TABLE chapters ADD COLUMN IF NOT EXISTS meeting_frequency TEXT
    CHECK (meeting_frequency IN ('weekly', 'biweekly', 'monthly', 'other'));
ALTER TABLE chapters ADD COLUMN IF NOT EXISTS member_count INTEGER DEFAULT 0;
ALTER TABLE chapters ADD COLUMN IF NOT EXISTS max_members INTEGER;
ALTER TABLE chapters ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 3. AFFILIATE ACTIVITY LOG
-- ============================================================================
CREATE TABLE IF NOT EXISTS affiliate_activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    affiliate_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL CHECK (activity_type IN (
        'chapter_created', 'chapter_updated', 'chapter_suspended',
        'leader_assigned', 'leader_removed', 'member_approved',
        'subscription_updated', 'plan_changed', 'org_updated'
    )),
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_orgs_affiliate_status ON organizations(subscription_status);
CREATE INDEX IF NOT EXISTS idx_chapters_member_count ON chapters(member_count);
CREATE INDEX IF NOT EXISTS idx_chapters_meeting_day ON chapters(meeting_day);
CREATE INDEX IF NOT EXISTS idx_affiliate_log_affiliate ON affiliate_activity_log(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_log_type ON affiliate_activity_log(activity_type);
CREATE INDEX IF NOT EXISTS idx_affiliate_log_created ON affiliate_activity_log(created_at);

-- 5. TRIGGER: Update chapter member_count when members change
-- ============================================================================
CREATE OR REPLACE FUNCTION update_chapter_member_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.membership_status = 'approved' THEN
    UPDATE public.chapters SET member_count = member_count + 1 WHERE id = NEW.chapter_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.membership_status != 'approved' AND NEW.membership_status = 'approved' THEN
      UPDATE public.chapters SET member_count = member_count + 1 WHERE id = NEW.chapter_id;
    ELSIF OLD.membership_status = 'approved' AND NEW.membership_status != 'approved' THEN
      UPDATE public.chapters SET member_count = GREATEST(member_count - 1, 0) WHERE id = NEW.chapter_id;
    END IF;
  ELSIF TG_OP = 'DELETE' AND OLD.membership_status = 'approved' THEN
    UPDATE public.chapters SET member_count = GREATEST(member_count - 1, 0) WHERE id = OLD.chapter_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_member_count_change ON chapter_members;
CREATE TRIGGER on_member_count_change
  AFTER INSERT OR UPDATE OR DELETE ON chapter_members
  FOR EACH ROW
  EXECUTE FUNCTION update_chapter_member_count();

-- 6. RLS POLICIES
-- ============================================================================
ALTER TABLE affiliate_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "aal_select_policy" ON affiliate_activity_log
  FOR SELECT
  USING (
    is_platform_admin()
    OR affiliate_id = auth.uid()
  );

CREATE POLICY "aal_insert_policy" ON affiliate_activity_log
  FOR INSERT
  WITH CHECK (
    affiliate_id = auth.uid()
    OR is_platform_admin()
  );