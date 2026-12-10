import { test, expect } from '@playwright/test';

test.describe('Programmes', () => {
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

  test('navigates to programmes page', async ({ page }) => {
    await page.click('nav a:has-text("Programmes")');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: 'Programmes' })).toBeVisible();
  });
});