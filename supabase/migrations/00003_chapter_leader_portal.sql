-- ============================================================================
-- BROTHERHOOD NATION — Migration 00003: Chapter Leader Portal Extensions
-- Extends events and opportunities with management fields for Chapter Leaders.
-- Adds event categories, approval workflows, and RSVP tracking enhancements.
-- ============================================================================

-- 1. EXTEND EVENTS TABLE
-- ============================================================================
ALTER TABLE events ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS max_attendees INTEGER;
ALTER TABLE events ADD COLUMN IF NOT EXISTS category TEXT CHECK (category IN ('networking', 'workshop', 'social', 'mentorship', 'speaker', 'community_service', 'other'));
ALTER TABLE events ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;
ALTER TABLE events ADD COLUMN IF NOT EXISTS is_virtual BOOLEAN DEFAULT false;
ALTER TABLE events ADD COLUMN IF NOT EXISTS virtual_meeting_url TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS address_line1 TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS address_line2 TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS zip_code TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE events ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- 2. EXTEND OPPORTUNITIES TABLE
-- ============================================================================
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS company_name TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS contact_name TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS contact_phone TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS location_city TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS location_state TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS compensation TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS urgency TEXT CHECK (urgency IN ('low', 'medium', 'high', 'urgent'));
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS reviewer_notes TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 3. EVENT RSVP ENHANCEMENTS
-- ============================================================================

-- Add attendee count to events for quick queries
ALTER TABLE events ADD COLUMN IF NOT EXISTS attendee_count INTEGER DEFAULT 0;

-- Trigger to update attendee_count on RSVP changes
CREATE OR REPLACE FUNCTION update_event_attendee_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'going' THEN
    UPDATE public.events SET attendee_count = attendee_count + 1 WHERE id = NEW.event_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != 'going' AND NEW.status = 'going' THEN
      UPDATE public.events SET attendee_count = attendee_count + 1 WHERE id = NEW.event_id;
    ELSIF OLD.status = 'going' AND NEW.status != 'going' THEN
      UPDATE public.events SET attendee_count = attendee_count - 1 WHERE id = NEW.event_id;
    END IF;
  ELSIF TG_OP = 'DELETE' AND OLD.status = 'going' THEN
    UPDATE public.events SET attendee_count = attendee_count - 1 WHERE id = OLD.event_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_rsvp_attendee_count ON event_rsvps;
CREATE TRIGGER on_rsvp_attendee_count
  AFTER INSERT OR UPDATE OR DELETE ON event_rsvps
  FOR EACH ROW
  EXECUTE FUNCTION update_event_attendee_count();

-- 4. EVENT APPROVAL WORKFLOW
-- ============================================================================

-- Add is_approved flag to events for chapter-level moderation
ALTER TABLE events ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT true;
ALTER TABLE events ADD COLUMN IF NOT EXISTS requires_moderation BOOLEAN DEFAULT false;

-- 5. OPPORTUNITY APPROVAL WORKFLOW
-- ============================================================================

-- Update opportunities to support approval workflows
-- is_approved and requires_review already exist in the schema
-- Add reviewed_by and reviewed_at tracking (added above)

-- Trigger to update timestamps
CREATE OR REPLACE FUNCTION update_opportunity_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_opportunity_updated ON opportunities;
CREATE TRIGGER on_opportunity_updated
  BEFORE UPDATE ON opportunities
  FOR EACH ROW
  EXECUTE FUNCTION update_opportunity_timestamp();

-- 6. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_events_start_time ON events(start_time);
CREATE INDEX IF NOT EXISTS idx_events_is_featured ON events(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_events_is_approved ON events(is_approved);
CREATE INDEX IF NOT EXISTS idx_opportunities_urgency ON opportunities(urgency);
CREATE INDEX IF NOT EXISTS idx_opportunities_is_approved ON opportunities(is_approved);
CREATE INDEX IF NOT EXISTS idx_opportunities_reviewed_by ON opportunities(reviewed_by) WHERE reviewed_by IS NOT NULL;

-- 7. RLS ENHANCEMENTS
-- ============================================================================

-- Drop existing policies to recreate with broader chapter leader access
DROP POLICY IF EXISTS "events_insert_policy" ON events;
DROP POLICY IF EXISTS "events_update_policy" ON events;

-- Chapter leaders and members can both create events
-- (members can suggest, leaders approve)
CREATE POLICY "events_insert_policy" ON events
  FOR INSERT
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = events.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
    OR EXISTS (SELECT 1 FROM chapter_members WHERE chapter_id = events.chapter_id AND user_id = auth.uid() AND membership_status = 'approved')
  );

-- Chapter leaders/affiliates/admin can update events
CREATE POLICY "events_update_policy" ON events
  FOR UPDATE
  USING (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = events.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  )
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = events.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  );

-- Drop and recreate opportunities policies
DROP POLICY IF EXISTS "opportunities_insert_policy" ON opportunities;
DROP POLICY IF EXISTS "opportunities_update_policy" ON opportunities;

-- Chapter members can create opportunities
CREATE POLICY "opportunities_insert_policy" ON opportunities
  FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND (chapter_id = ANY(get_user_chapter_ids()) OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = opportunities.chapter_id AND user_id = auth.uid()))
  );

-- Chapter leaders can approve; author can edit their own
CREATE POLICY "opportunities_update_policy" ON opportunities
  FOR UPDATE
  USING (
    is_platform_admin()
    OR author_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = opportunities.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  )
  WITH CHECK (
    is_platform_admin()
    OR author_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = opportunities.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  );