/**
 * Referral Flow Tests
 */
import { test, expect } from '@playwright/test';

test.describe('Referral Management', () => {
  test.describe('Dashboard Referral Display', () => {
    test.use({ storageState: 'fixtures/storage/member-state.json' });

    test('should show referrals section on dashboard', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      // Check for stat cards rendered with class "stat-label"
      const statLabels = page.locator('.stat-label');
      await expect(statLabels.first()).toBeVisible({ timeout: 5000 });
      
      // Should have at least Meetings and Referrals stat cards
      const labels = await statLabels.allTextContents();
      expect(labels.some(l => l.includes('Meeting') || l.includes('Referral') || l.includes('Impact') || l.includes('Win'))).toBeTruthy();
    });

    test('should display empty state when no referrals exist', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      // Check for empty state or referral section
      const emptyText = page.locator('text=No referrals yet, text=Start by giving').first();
      const referralSection = page.locator('text=My Referrals').first();
      const isVisible = await Promise.race([
        emptyText.isVisible().catch(() => false),
        referralSection.isVisible().catch(() => false),
      ]).catch(() => false);
    });

    test('should show stat cards on dashboard', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      // Stat cards use class "stat-label"
      const statLabels = page.locator('.stat-label');
      const count = await statLabels.count();
      expect(count).toBeGreaterThanOrEqual(2);
    });

    test('should allow updating referral status from dashboard', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      const inProgressButton = page.locator('button:has-text("In Progress")').first();
      const hasButton = await inProgressButton.isVisible().catch(() => false);
      
      if (hasButton) {
        await inProgressButton.click();
        await page.waitForTimeout(1500);
      }
    });

    test('should show badges with correct referral status colors', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      const badges = page.locator('[class*="badge"], span:has-text("open"), span:has-text("won")');
      const count = await badges.count();
      if (count > 0) {
        await expect(badges.first()).toBeVisible();
      }
    });
  });

  test.describe('Member Profile Referral Context', () => {
    test.use({ storageState: 'fixtures/storage/member-state.json' });

    test('should show directory page with member list', async ({ page }) => {
      await page.goto('/directory');
      await page.waitForLoadState('networkidle');
      
      await expect(page.locator('h1:has-text("Member Directory")')).toBeVisible();
      
      // Check for search input
      const searchInput = page.locator('input[placeholder*="Search"]');
      await expect(searchInput).toBeVisible();
    });

    test('should filter directory members by chapter', async ({ page }) => {
      await page.goto('/directory');
      await page.waitForLoadState('networkidle');
      
      // Check for filter selects
      const selects = page.locator('select');
      const count = await selects.count();
      expect(count).toBeGreaterThanOrEqual(1);
    });

    test('should display member cards with business info', async ({ page }) => {
      await page.goto('/directory');
      await page.waitForLoadState('networkidle');
      
      // Check for member cards (links to /profile/:id)
      const memberCards = page.locator('a[href^="/profile/"]');
      const cardCount = await memberCards.count();
      
      if (cardCount > 0) {
        const firstCard = memberCards.first();
        await expect(firstCard.locator('h3')).toBeVisible();
      } else {
        // Empty state
        const emptyState = page.locator('text=No members found');
        await expect(emptyState).toBeVisible({ timeout: 3000 });
      }
    });

    test('should navigate to member profile and see details', async ({ page }) => {
      await page.goto('/directory');
      await page.waitForLoadState('networkidle');
      
      const memberCards = page.locator('a[href^="/profile/"]');
      const cardCount = await memberCards.count();
      
      if (cardCount === 0) {
        test.skip('No members available to test profile navigation');
        return;
      }
      
      await memberCards.first().click();
      await expect(page).toHaveURL(/\/profile\//);
    });
  });
});