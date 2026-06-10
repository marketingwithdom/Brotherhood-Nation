-- ============================================================================
-- BROTHERHOOD NATION — Migration 00004: Collaborative Projects System
-- Extends projects with team collaboration, task management, and milestones
-- ============================================================================

-- 1. EXTEND PROJECTS TABLE
-- ============================================================================
ALTER TABLE projects ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE projects ADD COLUMN IF NOT EXISTS tags TEXT[];
ALTER TABLE projects ADD COLUMN IF NOT EXISTS target_audience TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS key_metrics TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS resources_needed TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS github_url TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS slack_channel TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS target_completion_date DATE;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS member_count INTEGER DEFAULT 1;

-- 2. PROJECT MEMBERS (team roster)
-- ============================================================================
CREATE TABLE IF NOT EXISTS project_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'co_leader', 'member', 'advisor', 'contributor')),
    joined_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (project_id, user_id)
);

-- 3. PROJECT TASKS
-- ============================================================================
CREATE TABLE IF NOT EXISTS project_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
    priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    due_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. PROJECT MILESTONES
-- ============================================================================
CREATE TABLE IF NOT EXISTS project_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. PROJECT COMMENTS / DISCUSSIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS project_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    parent_id UUID REFERENCES project_comments(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_project_members_project_id ON project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user_id ON project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_project_id ON project_tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_assigned_to ON project_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_project_tasks_status ON project_tasks(status);
CREATE INDEX IF NOT EXISTS idx_project_milestones_project_id ON project_milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_project_comments_project_id ON project_comments(project_id);
CREATE INDEX IF NOT EXISTS idx_projects_member_count ON projects(member_count);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

-- 7. TRIGGER FUNCTIONS
-- ============================================================================

-- Update project timestamp on changes
CREATE OR REPLACE FUNCTION update_project_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_project_updated ON projects;
CREATE TRIGGER on_project_updated
  BEFORE UPDATE ON projects
  FOR EACH ROW
  EXECUTE FUNCTION update_project_timestamp();

-- Update member_count when members join/leave
CREATE OR REPLACE FUNCTION update_project_member_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.projects SET member_count = member_count + 1 WHERE id = NEW.project_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.projects SET member_count = GREATEST(member_count - 1, 0) WHERE id = OLD.project_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_project_member_change ON project_members;
CREATE TRIGGER on_project_member_change
  AFTER INSERT OR DELETE ON project_members
  FOR EACH ROW
  EXECUTE FUNCTION update_project_member_count();

-- Auto-set project leader as first member
CREATE OR REPLACE FUNCTION add_project_leader_as_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.project_members (project_id, user_id, role)
  VALUES (NEW.id, NEW.leader_id, 'leader')
  ON CONFLICT (project_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_project_created_add_leader ON projects;
CREATE TRIGGER on_project_created_add_leader
  AFTER INSERT ON projects
  FOR EACH ROW
  EXECUTE FUNCTION add_project_leader_as_member();

-- 8. RLS POLICIES
-- ============================================================================
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_comments ENABLE ROW LEVEL SECURITY;

-- Project Members
CREATE POLICY "pm_select_policy" ON project_members
  FOR SELECT
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
    OR project_id IN (SELECT id FROM projects WHERE chapter_id = ANY(get_user_chapter_ids()))
    OR EXISTS (SELECT 1 FROM user_roles WHERE chapter_id = (SELECT chapter_id FROM projects WHERE id = project_members.project_id) AND user_id = auth.uid())
  );

CREATE POLICY "pm_insert_policy" ON project_members
  FOR INSERT
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM project_members WHERE project_id = NEW.project_id AND user_id = auth.uid() AND role IN ('leader', 'co_leader'))
  );

CREATE POLICY "pm_delete_policy" ON project_members
  FOR DELETE
  USING (
    is_platform_admin()
    OR user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM project_members WHERE project_id = O.project_id AND user_id = auth.uid() AND role IN ('leader', 'co_leader'))
  );

-- Project Tasks
CREATE POLICY "pt_select_policy" ON project_tasks
  FOR SELECT
  USING (
    is_platform_admin()
    OR assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR project_id IN (SELECT id FROM projects WHERE chapter_id = ANY(get_user_chapter_ids()))
  );

CREATE POLICY "pt_insert_policy" ON project_tasks
  FOR INSERT
  WITH CHECK (
    is_platform_admin()
    OR created_by = auth.uid()
    AND EXISTS (SELECT 1 FROM project_members WHERE project_id = NEW.project_id AND user_id = auth.uid())
  );

CREATE POLICY "pt_update_policy" ON project_tasks
  FOR UPDATE
  USING (
    is_platform_admin()
    OR created_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (SELECT 1 FROM project_members WHERE project_id = NEW.project_id AND user_id = auth.uid() AND role IN ('leader', 'co_leader'))
  );

-- Project Milestones
CREATE POLICY "pms_select_policy" ON project_milestones
  FOR SELECT
  USING (
    is_platform_admin()
    OR project_id IN (SELECT id FROM projects WHERE chapter_id = ANY(get_user_chapter_ids()))
  );

CREATE POLICY "pms_insert_policy" ON project_milestones
  FOR INSERT
  WITH CHECK (
    is_platform_admin()
    OR EXISTS (SELECT 1 FROM project_members WHERE project_id = NEW.project_id AND user_id = auth.uid() AND role IN ('leader', 'co_leader'))
  );

-- Project Comments
CREATE POLICY "pc_select_policy" ON project_comments
  FOR SELECT
  USING (
    is_platform_admin()
    OR author_id = auth.uid()
    OR project_id IN (SELECT id FROM projects WHERE chapter_id = ANY(get_user_chapter_ids()))
  );

CREATE POLICY "pc_insert_policy" ON project_comments
  FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (SELECT 1 FROM project_members WHERE project_id = NEW.project_id AND user_id = auth.uid())
  );