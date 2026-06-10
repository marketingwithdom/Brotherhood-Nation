-- ============================================================================
-- BROTHERHOOD NATION — Complete Schema Migration
-- Includes: tables, RLS policies, triggers, functions, and role synchronization
-- ============================================================================

-- 1. ENUMS
-- ============================================================================
-- Already created: user_role_type (platform_admin, affiliate, chapter_leader, member)

-- 2. TABLES
-- ============================================================================

-- organizations: Top-level entities that own chapters/affiliates
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- chapters: Local networking chapters, owned by an organization
CREATE TABLE IF NOT EXISTS chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    city TEXT,
    state TEXT,
    region TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    visibility TEXT DEFAULT 'public_apply' CHECK (visibility IN ('public_apply', 'private_invite', 'hidden')),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- profiles: Extended user data (linked to auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    business_name TEXT,
    job_title TEXT,
    industry TEXT,
    bio TEXT,
    city TEXT,
    state TEXT,
    profile_photo_url TEXT,
    linkedin_url TEXT,
    website_url TEXT,
    skills TEXT[],
    needs TEXT[],
    goals TEXT[],
    startup_interests TEXT[],
    mentorship_interest BOOLEAN DEFAULT false,
    advisor_interest BOOLEAN DEFAULT false,
    national_visibility BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- user_roles: Multi-tenant role assignments
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    role user_role_type NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT unique_user_org_chapter_role UNIQUE (user_id, org_id, chapter_id, role)
);

-- license_applications: Affiliate applications to run a chapter
CREATE TABLE IF NOT EXISTS license_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    city_region TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'onboarding')),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- events: Chapter events
CREATE TABLE IF NOT EXISTS events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT CHECK (type IN ('networking', 'workshop', 'social', 'mentorship', 'other')),
    location TEXT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- event_rsvps: RSVPs for events
CREATE TABLE IF NOT EXISTS event_rsvps (
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'going' CHECK (status IN ('going', 'maybe', 'not_going')),
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, event_id)
);

-- meetings: 1-on-1 networking meetings between members
CREATE TABLE IF NOT EXISTS meetings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    requester_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    scheduled_at TIMESTAMPTZ,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'completed', 'cancelled', 'declined')),
    type TEXT CHECK (type IN ('coffee', 'lunch', 'virtual', 'phone', 'other')),
    notes TEXT,
    follow_up_action TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- referrals: Business referrals between members
CREATE TABLE IF NOT EXISTS referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    description TEXT,
    estimated_value NUMERIC,
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed_won', 'closed_lost')),
    follow_up_date TIMESTAMPTZ,
    outcome TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- opportunities: Business opportunities / leads
CREATE TABLE IF NOT EXISTS opportunities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type TEXT CHECK (type IN ('referral', 'partnership', 'job', 'investment', 'other')),
    description TEXT,
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
    is_approved BOOLEAN DEFAULT false,
    requires_review BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- projects: Collaborative projects within chapters
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    leader_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    problem TEXT,
    solution TEXT,
    business_model TEXT,
    status TEXT DEFAULT 'idea' CHECK (status IN ('idea', 'in_progress', 'launched', 'completed')),
    visibility TEXT DEFAULT 'chapter' CHECK (visibility IN ('chapter', 'org', 'public')),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- chapter_members: Track membership and join requests
CREATE TABLE IF NOT EXISTS chapter_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    membership_status TEXT NOT NULL DEFAULT 'pending' CHECK (membership_status IN ('pending', 'approved', 'rejected', 'left')),
    joined_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (chapter_id, user_id)
);

-- 3. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_chapter_id ON user_roles(chapter_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_org_id ON user_roles(org_id);
CREATE INDEX IF NOT EXISTS idx_chapter_members_chapter_id ON chapter_members(chapter_id);
CREATE INDEX IF NOT EXISTS idx_chapter_members_user_id ON chapter_members(user_id);
CREATE INDEX IF NOT EXISTS idx_chapter_members_status ON chapter_members(membership_status);
CREATE INDEX IF NOT EXISTS idx_events_chapter_id ON events(chapter_id);
CREATE INDEX IF NOT EXISTS idx_events_start_time ON events(start_time);
CREATE INDEX IF NOT EXISTS idx_meetings_chapter_id ON meetings(chapter_id);
CREATE INDEX IF NOT EXISTS idx_meetings_requester_id ON meetings(requester_id);
CREATE INDEX IF NOT EXISTS idx_meetings_receiver_id ON meetings(receiver_id);
CREATE INDEX IF NOT EXISTS idx_referrals_chapter_id ON referrals(chapter_id);
CREATE INDEX IF NOT EXISTS idx_referrals_sender_id ON referrals(sender_id);
CREATE INDEX IF NOT EXISTS idx_referrals_receiver_id ON referrals(receiver_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_chapter_id ON opportunities(chapter_id);
CREATE INDEX IF NOT EXISTS idx_projects_chapter_id ON projects(chapter_id);
CREATE INDEX IF NOT EXISTS idx_license_applications_user_id ON license_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_license_applications_status ON license_applications(status);

-- 4. HELPER FUNCTIONS
-- ============================================================================

-- Get the current user's role for a given context
CREATE OR REPLACE FUNCTION get_user_role(target_user_id UUID, target_org_id UUID DEFAULT NULL, target_chapter_id UUID DEFAULT NULL)
RETURNS user_role_type
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM user_roles
  WHERE user_id = target_user_id
    AND (org_id = target_org_id OR target_org_id IS NULL)
    AND (chapter_id = target_chapter_id OR target_chapter_id IS NULL)
  ORDER BY
    CASE role
      WHEN 'platform_admin' THEN 0
      WHEN 'affiliate' THEN 1
      WHEN 'chapter_leader' THEN 2
      WHEN 'member' THEN 3
    END
  LIMIT 1;
$$;

-- Check if current user is a platform admin
CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
      AND role = 'platform_admin'
  );
$$;

-- Check if current user has a role in a specific chapter
CREATE OR REPLACE FUNCTION has_chapter_role(target_chapter_id UUID, required_role user_role_type DEFAULT 'member')
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
      AND chapter_id = target_chapter_id
      AND role <= required_role::text::user_role_type
  );
$$;

-- Check if current user has org-level role
CREATE OR REPLACE FUNCTION has_org_role(target_org_id UUID, required_role user_role_type DEFAULT 'affiliate')
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
      AND org_id = target_org_id
      AND role <= required_role::text::user_role_type
  );
$$;

-- Get user's chapter IDs (chapters they are members of)
CREATE OR REPLACE FUNCTION get_user_chapter_ids()
RETURNS UUID[]
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT ARRAY(
    SELECT chapter_id FROM chapter_members
    WHERE user_id = auth.uid()
      AND membership_status = 'approved'
    UNION
    SELECT chapter_id FROM user_roles
    WHERE user_id = auth.uid()
      AND chapter_id IS NOT NULL
  );
$$;

-- Get user's org IDs
CREATE OR REPLACE FUNCTION get_user_org_ids()
RETURNS UUID[]
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT ARRAY(
    SELECT org_id FROM user_roles
    WHERE user_id = auth.uid()
      AND org_id IS NOT NULL
  );
$$;

-- 5. TRIGGER FUNCTIONS
-- ============================================================================

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Update timestamps on profile changes
CREATE OR REPLACE FUNCTION update_profile_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_updated ON profiles;
CREATE TRIGGER on_profile_updated
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_timestamp();

-- When a chapter_member is approved, auto-assign the 'member' role
CREATE OR REPLACE FUNCTION handle_member_approved()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org_id UUID;
BEGIN
  IF NEW.membership_status = 'approved' AND OLD.membership_status = 'pending' THEN
    -- Get the chapter's org_id
    SELECT org_id INTO v_org_id FROM public.chapters WHERE id = NEW.chapter_id;

    -- Insert member role if not exists
    INSERT INTO public.user_roles (user_id, org_id, chapter_id, role)
    VALUES (NEW.user_id, v_org_id, NEW.chapter_id, 'member')
    ON CONFLICT (user_id, org_id, chapter_id, role) DO NOTHING;

    NEW.joined_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_member_approved ON chapter_members;
CREATE TRIGGER on_member_approved
  AFTER UPDATE OF membership_status ON chapter_members
  FOR EACH ROW
  WHEN (NEW.membership_status = 'approved' AND OLD.membership_status = 'pending')
  EXECUTE FUNCTION handle_member_approved();

-- When an affiliate application is approved, auto-assign 'affiliate' role
CREATE OR REPLACE FUNCTION handle_affiliate_approved()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_default_org_id UUID;
  v_slug TEXT;
BEGIN
  IF NEW.status = 'approved' AND OLD.status IN ('pending', 'under_review') THEN
    -- Create a slug for the org
    v_slug := LOWER(REGEXP_REPLACE(COALESCE(NEW.city_region, 'general'), '\s+', '-', 'g'));

    -- Find or create the default organization for this affiliate
    INSERT INTO public.organizations (name, slug)
    VALUES (
      COALESCE(NEW.city_region, 'General') || ' Chapter',
      v_slug
    )
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_default_org_id;

    -- Assign affiliate role
    INSERT INTO public.user_roles (user_id, org_id, role)
    VALUES (NEW.user_id, v_default_org_id, 'affiliate')
    ON CONFLICT (user_id, org_id, chapter_id, role) WHERE chapter_id IS NULL DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_affiliate_approved ON license_applications;
CREATE TRIGGER on_affiliate_approved
  AFTER UPDATE OF status ON license_applications
  FOR EACH ROW
  WHEN (NEW.status = 'approved' AND OLD.status IN ('pending', 'under_review'))
  EXECUTE FUNCTION handle_affiliate_approved();

-- 6. ENABLE RLS ON ALL TABLES
-- ============================================================================
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE license_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapter_members ENABLE ROW LEVEL SECURITY;

-- 7. RLS POLICIES
-- ============================================================================

-- ========================================================================
-- PROFILES
-- ========================================================================

-- Anyone can view profiles (for networking purposes)
-- Platform admin can view all; users can see others in their chapters
CREATE POLICY "profiles_select_policy" ON profiles
  FOR SELECT
  USING (
    -- Own profile
    id = auth.uid()
    -- Platform admin
    OR is_platform_admin()
    -- Member of same chapter
    OR id = ANY(ARRAY(
      SELECT cm.user_id FROM chapter_members cm
      WHERE cm.chapter_id = ANY(get_user_chapter_ids())
        AND cm.membership_status = 'approved'
    ))
    -- Has explicit user_role in same org/chapter
    OR EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = auth.uid()
        AND (
          (ur.org_id IS NOT NULL AND ur.org_id IN (
            SELECT org_id FROM user_roles WHERE user_id = profiles.id AND org_id IS NOT NULL
          ))
          OR
          (ur.chapter_id IS NOT NULL AND ur.chapter_id IN (
            SELECT chapter_id FROM user_roles WHERE user_id = profiles.id AND chapter_id IS NOT NULL
          ))
        )
    )
  );

-- Users can update their own profile only
CREATE POLICY "profiles_update_policy" ON profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Only platform admin can insert (trigger handles signup)
CREATE POLICY "profiles_insert_policy" ON profiles
  FOR INSERT
  WITH CHECK (id = auth.uid());

-- ========================================================================
-- ORGANIZATIONS
-- ========================================================================

-- Platform admin: full access
-- Affiliates: can see their own org
-- Others: can see active orgs (for browsing)
CREATE POLICY "organizations_select_policy" ON organizations
  FOR SELECT
  USING (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE org_id = id AND user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM chapters WHERE org_id = id AND status = 'active')
  );

-- Only platform admin can modify organizations
CREATE POLICY "organizations_insert_policy" ON organizations
  FOR INSERT
  WITH CHECK (is_platform_admin());

CREATE POLICY "organizations_update_policy" ON organizations
  FOR UPDATE
  USING (is_platform_admin())
  WITH CHECK (is_platform_admin());

CREATE POLICY "organizations_delete_policy" ON organizations
  FOR DELETE
  USING (is_platform_admin());

-- ========================================================================
-- CHAPTERS
-- ========================================================================

-- Platform admin: see all
-- Affiliate/chapter_leader: see chapters in their org
-- Members: see chapters they belong to
-- Everyone else: see active, public chapters
CREATE POLICY "chapters_select_policy" ON chapters
  FOR SELECT
  USING (
    is_platform_admin()
    OR (status = 'active' AND visibility IN ('public_apply', 'private_invite'))
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = id AND user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM chapter_members WHERE chapter_id = id AND user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM user_roles WHERE org_id = chapters.org_id AND user_id = auth.uid())
  );

-- Chapter creation - affiliate or platform admin
CREATE POLICY "chapters_insert_policy" ON chapters
  FOR INSERT
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE org_id = chapters.org_id AND user_id = auth.uid() AND role IN ('affiliate', 'chapter_leader'))
  );

-- Chapter update - chapter leader, affiliate of org, or platform admin
CREATE POLICY "chapters_update_policy" ON chapters
  FOR UPDATE
  USING (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
    OR EXISTS (SELECT 1 FROM user_roles WHERE org_id = chapters.org_id AND user_id = auth.uid() AND role = 'affiliate')
  )
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
    OR EXISTS (SELECT 1 FROM user_roles WHERE org_id = chapters.org_id AND user_id = auth.uid() AND role = 'affiliate')
  );

-- ========================================================================
-- USER ROLES
-- ========================================================================

-- Platform admin: see all
-- Users: see their own roles
-- Chapter leaders: see roles in their chapter
-- Affiliates: see roles in their org
CREATE POLICY "user_roles_select_policy" ON user_roles
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR org_id IN (SELECT unnest(get_user_org_ids()))
  );

-- Only platform admin can insert/update/delete roles directly
-- (Trigger handles automatic role assignment for members/affiliates)
CREATE POLICY "user_roles_insert_policy" ON user_roles
  FOR INSERT
  WITH CHECK (is_platform_admin());

CREATE POLICY "user_roles_update_policy" ON user_roles
  FOR UPDATE
  USING (is_platform_admin())
  WITH CHECK (is_platform_admin());

CREATE POLICY "user_roles_delete_policy" ON user_roles
  FOR DELETE
  USING (is_platform_admin());

-- ========================================================================
-- LICENSE APPLICATIONS
-- ========================================================================

-- Platform admin: see all
-- Users: see their own applications
CREATE POLICY "license_applications_select_policy" ON license_applications
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
  );

-- Users can submit applications
CREATE POLICY "license_applications_insert_policy" ON license_applications
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Only platform admin can update application status
CREATE POLICY "license_applications_update_policy" ON license_applications
  FOR UPDATE
  USING (is_platform_admin())
  WITH CHECK (is_platform_admin());

-- ========================================================================
-- CHAPTER MEMBERS
-- ========================================================================

-- Platform admin: see all
-- Chapter leaders: see members in their chapter
-- Affiliates: see members in their org's chapters
-- Users: see their own memberships
CREATE POLICY "chapter_members_select_policy" ON chapter_members
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = chapter_members.chapter_id AND user_id = auth.uid())
  );

-- Users can apply to join (insert with pending status)
CREATE POLICY "chapter_members_insert_policy" ON chapter_members
  FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND membership_status = 'pending'
  );

-- Chapter leaders and platform admin can update membership status
CREATE POLICY "chapter_members_update_policy" ON chapter_members
  FOR UPDATE
  USING (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = chapter_members.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  )
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = chapter_members.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  );

-- Users can remove their own membership
CREATE POLICY "chapter_members_delete_policy" ON chapter_members
  FOR DELETE
  USING (
    user_id = auth.uid()
    OR is_platform_admin()
  );

-- ========================================================================
-- EVENTS
-- ========================================================================

-- Platform admin: see all
-- Chapter members/leaders: see events in their chapter
-- Everyone: see public events
CREATE POLICY "events_select_policy" ON events
  FOR SELECT
  USING (
    is_platform_admin()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = events.chapter_id AND user_id = auth.uid())
    -- Public events in active chapters
    OR EXISTS (
      SELECT 1 FROM chapters
      WHERE id = events.chapter_id
        AND status = 'active'
        AND visibility IN ('public_apply', 'private_invite')
    )
  );

-- Chapter leaders/affiliates can create events
CREATE POLICY "events_insert_policy" ON events
  FOR INSERT
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = events.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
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

-- ========================================================================
-- EVENT RSVPS
-- ========================================================================

-- Users see their own RSVPs; chapter leaders see all RSVPs for their events
CREATE POLICY "event_rsvps_select_policy" ON event_rsvps
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM user_roles
      WHERE chapter_id = (SELECT chapter_id FROM events WHERE id = event_rsvps.event_id)
        AND user_id = auth.uid()
        AND role IN ('chapter_leader', 'affiliate')
    )
  );

-- Users can RSVP
CREATE POLICY "event_rsvps_insert_policy" ON event_rsvps
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Users can update their own RSVP
CREATE POLICY "event_rsvps_update_policy" ON event_rsvps
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ========================================================================
-- MEETINGS
-- ========================================================================

-- Platform admin: see all
-- Participants: see meetings they are part of
-- Chapter leaders: see meetings in their chapter
CREATE POLICY "meetings_select_policy" ON meetings
  FOR SELECT
  USING (
    is_platform_admin()
    OR requester_id = auth.uid()
    OR receiver_id = auth.uid()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = meetings.chapter_id AND user_id = auth.uid())
  );

-- Chapter members can request meetings
CREATE POLICY "meetings_insert_policy" ON meetings
  FOR INSERT
  WITH CHECK (
    requester_id = auth.uid()
    AND (chapter_id = ANY(get_user_chapter_ids()) OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = meetings.chapter_id AND user_id = auth.uid()))
  );

-- Participants can update meeting status; chapter leaders can manage
CREATE POLICY "meetings_update_policy" ON meetings
  FOR UPDATE
  USING (
    is_platform_admin()
    OR requester_id = auth.uid()
    OR receiver_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = meetings.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  )
  WITH CHECK (
    is_platform_admin()
    OR requester_id = auth.uid()
    OR receiver_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = meetings.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  );

-- ========================================================================
-- REFERRALS
-- ========================================================================

-- Platform admin: see all
-- Participants: see their referrals
-- Chapter leaders: see referrals in their chapter
CREATE POLICY "referrals_select_policy" ON referrals
  FOR SELECT
  USING (
    is_platform_admin()
    OR sender_id = auth.uid()
    OR receiver_id = auth.uid()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = referrals.chapter_id AND user_id = auth.uid())
  );

-- Chapter members can send referrals
CREATE POLICY "referrals_insert_policy" ON referrals
  FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()
    AND (chapter_id = ANY(get_user_chapter_ids()) OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = referrals.chapter_id AND user_id = auth.uid()))
  );

-- Sender or chapter leader/admin can update
CREATE POLICY "referrals_update_policy" ON referrals
  FOR UPDATE
  USING (
    is_platform_admin()
    OR sender_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = referrals.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  )
  WITH CHECK (
    is_platform_admin()
    OR sender_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = referrals.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  );

-- ========================================================================
-- OPPORTUNITIES
-- ========================================================================

-- Platform admin: see all
-- Chapter members: see opportunities in their chapter
CREATE POLICY "opportunities_select_policy" ON opportunities
  FOR SELECT
  USING (
    is_platform_admin()
    OR author_id = auth.uid()
    OR chapter_id = ANY(get_user_chapter_ids())
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = opportunities.chapter_id AND user_id = auth.uid())
  );

-- Chapter members can create opportunities
CREATE POLICY "opportunities_insert_policy" ON opportunities
  FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND (chapter_id = ANY(get_user_chapter_ids()) OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = opportunities.chapter_id AND user_id = auth.uid()))
  );

-- Author or chapter leader/admin can update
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

-- ========================================================================
-- PROJECTS
-- ========================================================================

-- Platform admin: see all
-- Chapter members: see projects in their chapter
CREATE POLICY "projects_select_policy" ON projects
  FOR SELECT
  USING (
    is_platform_admin()
    OR leader_id = auth.uid()
    OR visibility = 'public'
    OR (visibility = 'chapter' AND chapter_id = ANY(get_user_chapter_ids()))
    OR (visibility = 'org' AND EXISTS (
      SELECT 1 FROM user_roles
      WHERE org_id = (SELECT org_id FROM chapters WHERE id = projects.chapter_id)
        AND user_id = auth.uid()
    ))
  );

-- Chapter members can create projects
CREATE POLICY "projects_insert_policy" ON projects
  FOR INSERT
  WITH CHECK (
    leader_id = auth.uid()
    AND (chapter_id = ANY(get_user_chapter_ids()) OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = projects.chapter_id AND user_id = auth.uid()))
  );

-- Project leader or chapter leader/admin can update
CREATE POLICY "projects_update_policy" ON projects
  FOR UPDATE
  USING (
    is_platform_admin()
    OR leader_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = projects.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  )
  WITH CHECK (
    is_platform_admin()
    OR leader_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = projects.chapter_id AND user_id = auth.uid() AND role IN ('chapter_leader', 'affiliate'))
  );

-- 8. SEED DATA (Optional: Platform Admin)
-- ============================================================================
-- This is a placeholder. In production, create your platform admin via the app.
-- INSERT INTO user_roles (user_id, role) VALUES ('<admin-uuid>', 'platform_admin');
