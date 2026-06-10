-- ============================================================================
-- BROTHERHOOD NATION — Migration 00002: Meetings & Referrals KPI Extensions
-- Extends the meetings and referrals tables with KPI tracking fields,
-- adds engagement triggers, and creates edge function support structures.
-- ============================================================================

-- 1. EXTEND MEETINGS TABLE
-- ============================================================================
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS meeting_link TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS location_details TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS feedback TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS rating INTEGER CHECK (rating >= 1 AND rating <= 5);
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS cancelled_reason TEXT;

-- 2. EXTEND REFERRALS TABLE
-- ============================================================================
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS referral_source TEXT CHECK (referral_source IN ('chapter_meeting', 'event', 'direct', 'online', 'other'));
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS commission_value NUMERIC;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS tags TEXT[];
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS referral_type TEXT CHECK (referral_type IN ('client', 'partner', 'vendor', 'employee', 'investor', 'other'));
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 3. KPI SUMMARY TABLE (for fast dashboard queries)
-- ============================================================================
CREATE TABLE IF NOT EXISTS referral_kpi_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_referrals INTEGER DEFAULT 0,
    total_estimated_value NUMERIC DEFAULT 0,
    total_closed_value NUMERIC DEFAULT 0,
    closed_won_count INTEGER DEFAULT 0,
    closed_lost_count INTEGER DEFAULT 0,
    meeting_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (chapter_id, period, period_start)
);

CREATE TABLE IF NOT EXISTS meeting_kpi_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_meetings INTEGER DEFAULT 0,
    completed_meetings INTEGER DEFAULT 0,
    cancelled_meetings INTEGER DEFAULT 0,
    avg_rating NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (chapter_id, period, period_start)
);

-- 4. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_meetings_status ON meetings(status);
CREATE INDEX IF NOT EXISTS idx_meetings_scheduled_at ON meetings(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_meetings_completed_at ON meetings(completed_at);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals(status);
CREATE INDEX IF NOT EXISTS idx_referrals_estimated_value ON referrals(estimated_value);
CREATE INDEX IF NOT EXISTS idx_referrals_follow_up_date ON referrals(follow_up_date);
CREATE INDEX IF NOT EXISTS idx_referrals_updated_at ON referrals(updated_at);
CREATE INDEX IF NOT EXISTS idx_referral_kpi_chapter_period ON referral_kpi_summary(chapter_id, period, period_start);
CREATE INDEX IF NOT EXISTS idx_meeting_kpi_chapter_period ON meeting_kpi_summary(chapter_id, period, period_start);

-- 5. TRIGGER FUNCTIONS FOR KPI UPDATES
-- ============================================================================

-- Update referral KPI when a referral is created or status changes
CREATE OR REPLACE FUNCTION update_referral_kpi()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_period_start DATE;
  v_period_end DATE;
BEGIN
  -- Monthly period
  v_period_start := DATE_TRUNC('month', COALESCE(NEW.updated_at, NEW.created_at, now()));
  v_period_end := v_period_start + INTERVAL '1 month' - INTERVAL '1 day';

  INSERT INTO public.referral_kpi_summary (
    chapter_id, period, period_start, period_end,
    total_referrals, total_estimated_value, total_closed_value,
    closed_won_count, closed_lost_count
  )
  VALUES (
    NEW.chapter_id, 'monthly', v_period_start, v_period_end,
    1,
    COALESCE(NEW.estimated_value, 0),
    CASE WHEN NEW.status = 'closed_won' THEN COALESCE(NEW.estimated_value, 0) ELSE 0 END,
    CASE WHEN NEW.status = 'closed_won' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'closed_lost' THEN 1 ELSE 0 END
  )
  ON CONFLICT (chapter_id, period, period_start)
  DO UPDATE SET
    total_referrals = referral_kpi_summary.total_referrals + 1,
    total_estimated_value = referral_kpi_summary.total_estimated_value + COALESCE(NEW.estimated_value, 0),
    total_closed_value = referral_kpi_summary.total_closed_value +
      CASE WHEN NEW.status = 'closed_won' THEN COALESCE(NEW.estimated_value, 0) ELSE 0 END,
    closed_won_count = referral_kpi_summary.closed_won_count +
      CASE WHEN NEW.status = 'closed_won' THEN 1 ELSE 0 END,
    closed_lost_count = referral_kpi_summary.closed_lost_count +
      CASE WHEN NEW.status = 'closed_lost' THEN 1 ELSE 0 END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_referral_kpi_update ON referrals;
CREATE TRIGGER on_referral_kpi_update
  AFTER INSERT OR UPDATE OF status, estimated_value ON referrals
  FOR EACH ROW
  EXECUTE FUNCTION update_referral_kpi();

-- Update meeting KPI when a meeting is created or completed
CREATE OR REPLACE FUNCTION update_meeting_kpi()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_period_start DATE;
  v_period_end DATE;
BEGIN
  v_period_start := DATE_TRUNC('month', COALESCE(NEW.created_at, now()));
  v_period_end := v_period_start + INTERVAL '1 month' - INTERVAL '1 day';

  INSERT INTO public.meeting_kpi_summary (
    chapter_id, period, period_start, period_end,
    total_meetings, completed_meetings, cancelled_meetings, avg_rating
  )
  VALUES (
    NEW.chapter_id, 'monthly', v_period_start, v_period_end,
    1,
    CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END,
    COALESCE(NEW.rating, 0)::NUMERIC
  )
  ON CONFLICT (chapter_id, period, period_start)
  DO UPDATE SET
    total_meetings = meeting_kpi_summary.total_meetings + 1,
    completed_meetings = meeting_kpi_summary.completed_meetings +
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
    cancelled_meetings = meeting_kpi_summary.cancelled_meetings +
      CASE WHEN NEW.status = 'cancelled' THEN 1 ELSE 0 END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_meeting_kpi_update ON meetings;
CREATE TRIGGER on_meeting_kpi_update
  AFTER INSERT OR UPDATE OF status ON meetings
  FOR EACH ROW
  EXECUTE FUNCTION update_meeting_kpi();

-- Auto-set timestamps on referral updates
CREATE OR REPLACE FUNCTION update_referral_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  IF NEW.status = 'closed_won' OR NEW.status = 'closed_lost' THEN
    NEW.closed_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_referral_updated ON referrals;
CREATE TRIGGER on_referral_updated
  BEFORE UPDATE ON referrals
  FOR EACH ROW
  EXECUTE FUNCTION update_referral_timestamp();

-- Auto-set timestamps on meeting status changes
CREATE OR REPLACE FUNCTION update_meeting_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    NEW.completed_at = now();
  ELSIF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    NEW.cancelled_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_meeting_updated ON meetings;
CREATE TRIGGER on_meeting_updated
  BEFORE UPDATE ON meetings
  FOR EACH ROW
  EXECUTE FUNCTION update_meeting_timestamp();

-- 6. KPI VIEW FUNCTIONS
-- ============================================================================

-- Get referral stats for a chapter (monthly)
CREATE OR REPLACE FUNCTION get_chapter_referral_stats(target_chapter_id UUID)
RETURNS TABLE (
  total_referrals BIGINT,
  total_estimated_value NUMERIC,
  total_closed_value NUMERIC,
  closed_won_count BIGINT,
  closed_lost_count BIGINT,
  win_rate NUMERIC
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    COUNT(*)::BIGINT,
    COALESCE(SUM(estimated_value), 0),
    COALESCE(SUM(CASE WHEN status = 'closed_won' THEN estimated_value ELSE 0 END), 0),
    COUNT(*) FILTER (WHERE status = 'closed_won')::BIGINT,
    COUNT(*) FILTER (WHERE status = 'closed_lost')::BIGINT,
    CASE
      WHEN COUNT(*) FILTER (WHERE status IN ('closed_won', 'closed_lost')) > 0
      THEN ROUND(
        (COUNT(*) FILTER (WHERE status = 'closed_won')::NUMERIC /
         COUNT(*) FILTER (WHERE status IN ('closed_won', 'closed_lost'))::NUMERIC) * 100, 1
      )
      ELSE 0
    END
  FROM referrals
  WHERE chapter_id = target_chapter_id;
$$;

-- Get meeting stats for a chapter (monthly)
CREATE OR REPLACE FUNCTION get_chapter_meeting_stats(target_chapter_id UUID)
RETURNS TABLE (
  total_meetings BIGINT,
  completed_meetings BIGINT,
  pending_meetings BIGINT,
  cancelled_meetings BIGINT,
  avg_rating NUMERIC
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT
    COUNT(*)::BIGINT,
    COUNT(*) FILTER (WHERE status = 'completed')::BIGINT,
    COUNT(*) FILTER (WHERE status = 'pending')::BIGINT,
    COUNT(*) FILTER (WHERE status = 'cancelled')::BIGINT,
    COALESCE(ROUND(AVG(rating)::NUMERIC, 1), 0)
  FROM meetings
  WHERE chapter_id = target_chapter_id;
$$;

-- 7. RLS POLICIES FOR KPI TABLES
-- ============================================================================
ALTER TABLE referral_kpi_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_kpi_summary ENABLE ROW LEVEL SECURITY;

-- Platform admin can see all KPI data
-- Chapter leaders/affiliates can see their chapter's KPI data
-- Members can see their chapter's KPI data
CREATE POLICY "kpi_select_policy" ON referral_kpi_summary
  FOR SELECT
  USING (
    is_platform_admin()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = referral_kpi_summary.chapter_id AND user_id = auth.uid())
  );

CREATE POLICY "kpi_select_policy" ON meeting_kpi_summary
  FOR SELECT
  USING (
    is_platform_admin()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = meeting_kpi_summary.chapter_id AND user_id = auth.uid())
  );