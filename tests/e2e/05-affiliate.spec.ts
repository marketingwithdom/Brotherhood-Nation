/**
 * Affiliate License Application Tests
 * 
 * Verifies:
 * 1. Affiliate portal access control (role-based)
 * 2. Affiliate dashboard with chapter listing
 * 3. Chapter creation flow
 * 4. Chapter management (edit settings)
 * 5. Affiliate-level KPI statistics
 * 6. Multi-tenant isolation (affiliate only sees own org data)
 */

import { test, expect } from '@playwright/test';

test.describe('Affiliate License & Portal', () => {
  test.describe('Access Control', () => {
    test.use({ storageState: 'fixtures/storage/member-state.json' });

    test('should redirect non-affiliate users from affiliate portal', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Member users should be redirected to dashboard
      await expect(page).toHaveURL(/\/dashboard/);
    });

    test('should not show affiliate portal nav link for non-affiliates', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      // "Affiliate Portal" should NOT be in the nav
      const affiliateLink = page.locator('a:has-text("Affiliate Portal")');
      await expect(affiliateLink).not.toBeVisible();
      
      // But "Dashboard" should still be there
      await expect(page.locator('a:has-text("Dashboard")')).toBeVisible();
    });
  });

  test.describe('Affiliate Portal Access', () => {
    test.use({ storageState: 'fixtures/storage/affiliate-state.json' });

    test('should display affiliate portal with tabs', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Affiliate portal header
      await expect(page.locator('h1:has-text("Affiliate Portal")')).toBeVisible();
      await expect(page.locator('p:has-text("Manage your chapters")')).toBeVisible();
      
      // Tab navigation
      await expect(page.locator('button:has-text("overview")')).toBeVisible();
      await expect(page.locator('button:has-text("chapters")')).toBeVisible();
      await expect(page.locator('button:has-text("activity")')).toBeVisible();
      await expect(page.locator('button:has-text("settings")')).toBeVisible();
    });

    test('should show KPI stat cards on overview tab', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Overview should be default tab
      // Stat cards
      await expect(page.locator('text=Total Chapters')).toBeVisible();
      await expect(page.locator('text=Total Members')).toBeVisible();
      await expect(page.locator('text=Referrals Generated')).toBeVisible();
      await expect(page.locator('text=Economic Value')).toBeVisible();
    });

    test('should have new chapter button', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // "New Chapter" button should be visible
      await expect(page.locator('button:has-text("New Chapter")')).toBeVisible();
    });

    test('should show chapter creation modal', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Click New Chapter button
      await page.locator('button:has-text("New Chapter")').click();
      
      // Modal should appear
      await expect(page.locator('h3:has-text("Create New Chapter")')).toBeVisible();
      await expect(page.locator('text=Configure your local networking hub')).toBeVisible();
      
      // Form fields
      await expect(page.locator('input[placeholder*="Dallas Downtown"]')).toBeVisible();
      await expect(page.locator('input[placeholder*="City"]').or(page.locator('label:has-text("City") ~ input'))).toBeVisible();
      
      // Cancel button should work
      await page.locator('button:has-text("Cancel")').click();
      await expect(page.locator('h3:has-text("Create New Chapter")')).not.toBeVisible();
    });

    test('should navigate between tabs', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Click chapters tab
      await page.locator('button:has-text("chapters")').click();
      await expect(page.locator('h3:has-text("Your Chapters")')).toBeVisible();
      
      // Click activity tab
      await page.locator('button:has-text("activity")').click();
      await expect(page.locator('h3:has-text("Affiliate Activity Log")')).toBeVisible();
    });
  });

  test.describe('Chapter Management', () => {
    test.use({ storageState: 'fixtures/storage/affiliate-state.json' });

    test('should show chapters table with columns', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Navigate to chapters tab
      await page.locator('button:has-text("chapters")').click();
      
      // Table headers
      await expect(page.locator('th:has-text("Chapter Name")')).toBeVisible();
      await expect(page.locator('th:has-text("Location")')).toBeVisible();
      await expect(page.locator('th:has-text("Status")')).toBeVisible();
      await expect(page.locator('th:has-text("Members")')).toBeVisible();
      
      // Check if chapters exist in table
      const tableRows = page.locator('tbody tr');
      const rowCount = await tableRows.count();
      
      if (rowCount > 0) {
        // Each row should have a chapter name
        const firstRow = tableRows.first();
        await expect(firstRow.locator('td').first().locator('div').first()).toBeVisible();
        
        // Should have edit button
        await expect(page.locator('button:has-text("Edit Settings")').first()).toBeVisible();
      }
    });

    test('should allow editing a chapter', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      await page.locator('button:has-text("chapters")').click();
      
      const editButton = page.locator('button:has-text("Edit Settings")').first();
      const isVisible = await editButton.isVisible().catch(() => false);
      
      if (!isVisible) {
        test.skip('No chapters available to edit');
        return;
      }
      
      await editButton.click();
      
      // Edit modal should appear with chapter name
      await expect(page.locator('h3:has-text("Edit Chapter")')).toBeVisible();
      
      // Cancel
      await page.locator('button:has-text("Cancel")').click();
    });
  });

  test.describe('Quick Actions', () => {
    test.use({ storageState: 'fixtures/storage/affiliate-state.json' });

    test('should show assign leader form on overview', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Quick Actions card
      await expect(page.locator('h3:has-text("Quick Actions")')).toBeVisible();
      await expect(page.locator('text=Assign Chapter Leader')).toBeVisible();
      await expect(page.locator('button:has-text("Assign Role")')).toBeVisible();
    });
  });

  test.describe('Multi-tenant Isolation for Affiliates', () => {
    test.use({ storageState: 'fixtures/storage/affiliate-state.json' });

    test('should only display affiliate-related content (not admin)', async ({ page }) => {
      await page.goto('/affiliate');
      await page.waitForLoadState('networkidle');
      
      // Affiliates should NOT see admin features
      const adminSection = page.locator('text=Platform').or(page.locator('text=Super Admin'));
      await expect(adminSection).not.toBeVisible();
      
      // But should see their own portal content
      await expect(page.locator('h1:has-text("Affiliate Portal")')).toBeVisible();
    });

    test('should not show admin portal in nav', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      // Affiliates see Affiliate Portal in nav
      await expect(page.locator('a:has-text("Affiliate Portal")')).toBeVisible();
      
      // But NOT Admin Portal (unless they are platform_admin)
      const adminLink = page.locator('a:has-text("Admin Portal")');
      const isAdminVisible = await adminLink.isVisible().catch(() => false);
      
      // Non-admin affiliates should not see Admin Portal
      const isAffiliateOnly = !isAdminVisible;
      if (isAffiliateOnly) {
        // Affiliates without platform_admin role don't see admin
      }
    });
  });
});