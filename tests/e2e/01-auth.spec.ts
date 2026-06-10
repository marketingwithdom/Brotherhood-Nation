/**
 * Auth Flow Tests
 *
 * Verifies:
 * 1. Homepage loads with signup/login links
 * 2. Signup form renders and validates
 * 3. Login form renders and validates
 * 4. Authenticated user can see dashboard
 * 5. Sign out works correctly
 * 6. Protected routes redirect unauthenticated users
 */

import { test, expect } from '@playwright/test';

test.describe('Authentication Flows', () => {

  test.describe('Unauthenticated Access', () => {

    test('should display homepage with brand and CTA', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('text=Brotherhood').first()).toBeVisible();
      await expect(page.locator('text=Nation').first()).toBeVisible();
      await expect(page.locator('a:has-text("Login")')).toBeVisible();
      await expect(page.locator('a:has-text("Join Now")')).toBeVisible();
    });

    test('should redirect unauthenticated users from protected routes', async ({ page }) => {
      await page.goto('/dashboard');
      await expect(page).toHaveURL(/\/login/);
    });

    test('should redirect unauthenticated users from directory', async ({ page }) => {
      await page.goto('/directory');
      await expect(page).toHaveURL(/\/login/);
    });

    test('should redirect unauthenticated users from chapters', async ({ page }) => {
      await page.goto('/chapters');
      await expect(page).toHaveURL(/\/login/);
    });

    test('should show signup page with all required fields', async ({ page }) => {
      await page.goto('/signup');
      await expect(page.locator('#fullName')).toBeVisible();
      await expect(page.locator('#email')).toBeVisible();
      await expect(page.locator('#password')).toBeVisible();
      await expect(page.locator('button:has-text("Create Account")')).toBeVisible();
    });

    test('should show login page with all required fields', async ({ page }) => {
      await page.goto('/login');
      await expect(page.locator('#email')).toBeVisible();
      await expect(page.locator('#password')).toBeVisible();
      await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
    });

    test('should show validation errors for empty form submission', async ({ page }) => {
      await page.goto('/signup');
      await page.click('button[type="submit"]');
      await expect(page.locator('#fullName')).toHaveAttribute('required', '');
      await expect(page.locator('#email')).toHaveAttribute('required', '');
      await expect(page.locator('#password')).toHaveAttribute('required', '');
    });

    test('should show password visibility toggle on login', async ({ page }) => {
      await page.goto('/login');
      await page.waitForSelector('#email', { state: 'visible', timeout: 30000 });
      await expect(page.locator('#password')).toHaveAttribute('type', 'password');
      const toggleBtn = page.locator('#password').locator('..').locator('button');
      await toggleBtn.click();
      await expect(page.locator('#password')).toHaveAttribute('type', 'text');
      await toggleBtn.click();
      await expect(page.locator('#password')).toHaveAttribute('type', 'password');
    });

    test('should show error for invalid login credentials', async ({ page }) => {
      await page.goto('/login');
      await page.waitForSelector('#email', { state: 'visible', timeout: 30000 });
      await page.fill('#email', 'nonexistent@example.com');
      await page.fill('#password', 'wrongpassword');
      await page.click('button[type="submit"]');
      // Should stay on login page (failed auth)
      await page.waitForTimeout(3000);
      await expect(page.locator('#email')).toBeVisible({ timeout: 10000 });
    });

    test('should navigate from login to signup and back', async ({ page }) => {
      await page.goto('/login');
      await page.locator('a:has-text("Sign up")').click();
      await expect(page).toHaveURL(/\/signup/);
      await page.locator('a:has-text("Log in")').click();
      await expect(page).toHaveURL(/\/login/);
    });

    test('should navigate from homepage to signup via CTA', async ({ page }) => {
      await page.goto('/');
      await page.locator('a:has-text("Join Now")').first().click();
      await expect(page).toHaveURL(/\/signup/);
    });
  });

  test.describe('Authenticated User', () => {
    test.use({ storageState: 'fixtures/storage/member-state.json' });

    test('should show dashboard after login', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      const welcomeVisible = await page.locator('text=Welcome').isVisible().catch(() => false);
      const statsVisible = await page.locator('.stat-label').first().isVisible().catch(() => false);
      expect(welcomeVisible || statsVisible).toBeTruthy();
    });

    test('should show navigation links for authenticated user', async ({ page }) => {
      await page.goto('/dashboard');
      await expect(page.locator('a:has-text("Dashboard")')).toBeVisible();
      await expect(page.locator('a:has-text("Directory")')).toBeVisible();
      await expect(page.locator('a:has-text("Chapters")')).toBeVisible();
      await expect(page.locator('a:has-text("Projects")')).toBeVisible();
      await expect(page.locator('button:has-text("Sign Out")')).toBeVisible();
    });

    test('should be able to sign out', async ({ page }) => {
      await page.goto('/dashboard');
      await page.locator('button:has-text("Sign Out")').click();
      await expect(page).toHaveURL(/\//);
      await expect(page.locator('a:has-text("Login")')).toBeVisible();
    });
  });
});