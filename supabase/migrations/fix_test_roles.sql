-- ============================================================================
-- fix_test_roles.sql
-- Provisions initial admin role and ensures test user accounts have proper roles
-- Run this after schema migration to set up platform administration
-- Usage: psql "$SUPABASE_URL" -f fix_test_roles.sql
-- Or run via Supabase SQL Editor in Dashboard
-- ============================================================================

-- 1. Ensure the user_role_type enum exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_type') THEN
    CREATE TYPE user_role_type AS ENUM ('platform_admin', 'affiliate', 'chapter_leader', 'member');
  END IF;
END
$$;

-- 2. Create the platform admin role for the project owner
-- Replace the UUID below with the actual admin user's ID from auth.users
-- You can find it by running: SELECT id, email FROM auth.users;
DO $$
DECLARE
  admin_user_id UUID;
BEGIN
  -- Try to find by email (adjust email as needed)
  SELECT id INTO admin_user_id FROM auth.users WHERE email = 'admin@brotherhoodnation.com' LIMIT 1;
  
  -- If not found, try common admin emails
  IF admin_user_id IS NULL THEN
    SELECT id INTO admin_user_id FROM auth.users WHERE email LIKE '%admin%' LIMIT 1;
  END IF;
  
  -- If found, assign platform_admin role
  IF admin_user_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (admin_user_id, 'platform_admin')
    ON CONFLICT (user_id, org_id, chapter_id, role) WHERE org_id IS NULL AND chapter_id IS NULL DO NOTHING;
    
    RAISE NOTICE 'Platform admin role assigned to user: %', admin_user_id;
  ELSE
    RAISE WARNING 'No admin user found. Run: SELECT id, email FROM auth.users; then manually insert the role.';
    RAISE NOTICE 'Manual insert: INSERT INTO public.user_roles (user_id, role) VALUES (''<user-uuid>'', ''platform_admin'');';
  END IF;
END
$$;

-- 3. Ensure all users have profiles (fix any signup trigger gaps)
INSERT INTO public.profiles (id, full_name)
SELECT au.id, COALESCE(au.raw_user_meta_data->>'full_name', 'User ' || substring(au.id::text, 1, 8))
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 4. Verify the setup
SELECT '=== Role Summary ===' as info;
SELECT r.role, COUNT(*) as count
FROM public.user_roles r
GROUP BY r.role
ORDER BY r.role;

SELECT '=== Users without roles ===' as info;
SELECT au.email, au.id
FROM auth.users au
LEFT JOIN public.user_roles ur ON ur.user_id = au.id
WHERE ur.id IS NULL;