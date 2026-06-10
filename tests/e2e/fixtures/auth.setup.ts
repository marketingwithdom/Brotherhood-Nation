import { test as setup, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

/**
 * Auth Setup Fixture
 * 
 * Uses SUPABASE_SERVICE_ROLE_KEY to:
 * 1. Create/ensure test users via Admin API (bypasses email rate limits)
 * 2. Insert profile rows (handle_new_user trigger may not fire in all envs)
 * 3. Insert user_roles for leader, affiliate, admin (so portal pages render)
 */

const SUPABASE_URL = process.env.VITE_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Test user credentials — matching the seed script (scripts/seed-test-users.sh)
export const TEST_USERS = {
  member: {
    email: 'test-member@brotherhoodnation.com',
    password: 'Member123!',
    fullName: 'E2E Test Member',
    role: 'member' as const,
  },
  leader: {
    email: 'test-leader@brotherhoodnation.com',
    password: 'Leader123!',
    fullName: 'E2E Test Leader',
    role: 'chapter_leader' as const,
  },
  affiliate: {
    email: 'test-affiliate@brotherhoodnation.com',
    password: 'Affiliate123!',
    fullName: 'E2E Test Affiliate',
    role: 'affiliate' as const,
  },
  admin: {
    email: 'test-admin@brotherhoodnation.com',
    password: 'Admin123!',
    fullName: 'E2E Test Admin',
    role: 'platform_admin' as const,
  },
};

// Storage states (relative to tests/e2e/)
export const STORAGE_STATE_MEMBER = 'fixtures/storage/member-state.json';
export const STORAGE_STATE_LEADER = 'fixtures/storage/leader-state.json';
export const STORAGE_STATE_AFFILIATE = 'fixtures/storage/affiliate-state.json';
export const STORAGE_STATE_ADMIN = 'fixtures/storage/admin-state.json';

// Admin client using service_role_key
const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

type UserInfo = typeof TEST_USERS.member;

/**
 * Ensure a test user exists with full data setup:
 * 1. Create auth user (Admin API, no rate limits)
 * 2. Insert profile row (ensure it exists)
 * 3. Insert user_roles row for leader/affiliate/admin
 */
async function ensureTestUser(user: UserInfo) {
  // --- Step 1: Create or get auth user ---
  let userId: string | undefined;

  const { data: createData, error: createError } = await adminClient.auth.admin.createUser({
    email: user.email,
    password: user.password,
    email_confirm: true,
    user_metadata: { full_name: user.fullName },
  });

  if (createError) {
    // User may already exist — look them up
    const { data: users } = await adminClient.auth.admin.listUsers();
    const found = users?.users.find(u => u.email === user.email);
    if (found) {
      userId = found.id;
      console.log(`Found existing user: ${user.email} (id: ${userId})`);
    } else {
      console.error(`Admin createUser error for ${user.email}:`, createError.message);
      throw createError;
    }
  } else {
    userId = createData.user?.id;
    console.log(`Created test user: ${user.email} (id: ${userId})`);
  }

  if (!userId) throw new Error(`Could not get user ID for ${user.email}`);

  // --- Step 2: Ensure profile exists ---
  const { data: existingProfile } = await adminClient
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .single();

  if (!existingProfile) {
    const { error: profileErr } = await adminClient
      .from('profiles')
      .insert({ id: userId, full_name: user.fullName, updated_at: new Date().toISOString() });
    if (profileErr && !profileErr.message.includes('duplicate')) {
      console.error(`Profile insert error for ${user.email}:`, profileErr.message);
    } else {
      console.log(`Created profile for ${user.email}`);
    }
  }

  // --- Step 3: Ensure user_roles exists (for non-member roles) ---
  if (user.role !== 'member') {
    const { data: existingRole } = await adminClient
      .from('user_roles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (!existingRole) {
      const { error: roleErr } = await adminClient
        .from('user_roles')
        .insert({ user_id: userId, role: user.role });
      if (roleErr && !roleErr.message.includes('duplicate')) {
        console.error(`Role insert error for ${user.email}:`, roleErr.message);
      } else {
        console.log(`Assigned role '${user.role}' to ${user.email}`);
      }
    }
  }
}

/**
 * Sign in via the normal browser flow to get a valid session cookie.
 */
async function signInViaBrowser(page: any, user: UserInfo) {
  await page.goto('/login', { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('#email', { state: 'visible', timeout: 30_000 });
  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard**', { timeout: 15000 });
}

// ============================================================================
// Setup: authenticate as each role
// ============================================================================

setup('authenticate as member', async ({ page }) => {
  await ensureTestUser(TEST_USERS.member);
  await signInViaBrowser(page, TEST_USERS.member);
  await page.context().storageState({ path: STORAGE_STATE_MEMBER });
});

setup('authenticate as leader', async ({ page }) => {
  await ensureTestUser(TEST_USERS.leader);
  await signInViaBrowser(page, TEST_USERS.leader);
  await page.context().storageState({ path: STORAGE_STATE_LEADER });
});

setup('authenticate as affiliate', async ({ page }) => {
  await ensureTestUser(TEST_USERS.affiliate);
  await signInViaBrowser(page, TEST_USERS.affiliate);
  await page.context().storageState({ path: STORAGE_STATE_AFFILIATE });
});

setup('authenticate as admin', async ({ page }) => {
  await ensureTestUser(TEST_USERS.admin);
  await signInViaBrowser(page, TEST_USERS.admin);
  await page.context().storageState({ path: STORAGE_STATE_ADMIN });
});