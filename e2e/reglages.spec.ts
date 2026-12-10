import { test, expect } from '@playwright/test';

test.describe('Réglages', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Skip onboarding
    const passerButton = page.getByRole('button', { name: 'Passer' });
    if (await passerButton.isVisible()) {
      await passerButton.click();
      await page.waitForLoadState('networkidle');
    }
  });

  test('navigates to réglages page', async ({ page }) => {
    await page.click('nav a:has-text("Réglages")');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: 'Réglages' })).toBeVisible();
  });
});