-- ============================================================================
-- BROTHERHOOD NATION — Migration 00008: RLS Performance Tuning
-- Optimizes RLS policies for scale by reducing subquery complexity
-- ============================================================================

-- 1. Optimized Helper Functions
-- ============================================================================

-- Use a more efficient way to check if a user is a platform admin
-- By using a search_path and ensuring indexes are used.
CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
      AND role = 'platform_admin'
  );
$$;

-- 2. Optimized Profiles Policy
-- ============================================================================

DROP POLICY IF EXISTS "profiles_select_policy" ON profiles;

CREATE POLICY "profiles_select_policy" ON profiles
  FOR SELECT
  USING (
    -- Own profile
    id = auth.uid()
    -- Platform admin (cached check)
    OR is_platform_admin()
    -- Optimized: Member of same chapter
    -- Using a join-like EXISTS is generally faster than ANY(ARRAY(...))
    OR EXISTS (
      SELECT 1 FROM chapter_members cm1
      JOIN chapter_members cm2 ON cm1.chapter_id = cm2.chapter_id
      WHERE cm1.user_id = profiles.id
        AND cm2.user_id = auth.uid()
        AND cm1.membership_status = 'approved'
        AND cm2.membership_status = 'approved'
    )
    -- Optimized: Has explicit user_role in same org/chapter
    OR EXISTS (
      SELECT 1 FROM user_roles ur1
      JOIN user_roles ur2 ON (ur1.org_id = ur2.org_id OR ur1.chapter_id = ur2.chapter_id)
      WHERE ur1.user_id = profiles.id
        AND ur2.user_id = auth.uid()
    )
  );

-- 3. Optimized Chapter Members Policy
-- ============================================================================

DROP POLICY IF EXISTS "chapter_members_select_policy" ON chapter_members;

CREATE POLICY "chapter_members_select_policy" ON chapter_members
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
    -- Check if auth.uid() is a member of the same chapter
    OR EXISTS (
      SELECT 1 FROM chapter_members self
      WHERE self.chapter_id = chapter_members.chapter_id
        AND self.user_id = auth.uid()
        AND self.membership_status = 'approved'
    )
    -- Check if auth.uid() is a leader/affiliate of the chapter
    OR EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
        AND (chapter_id = chapter_members.chapter_id OR org_id = (SELECT org_id FROM chapters WHERE id = chapter_members.chapter_id))
        AND role IN ('chapter_leader', 'affiliate')
    )
  );

-- 4. Additional Indexes for RLS
-- ============================================================================

-- Ensure composite indexes for common RLS join patterns
CREATE INDEX IF NOT EXISTS idx_chapter_members_user_chapter_status 
ON chapter_members(user_id, chapter_id, membership_status);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_role_org 
ON user_roles(user_id, role, org_id);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_role_chapter 
ON user_roles(user_id, role, chapter_id);
