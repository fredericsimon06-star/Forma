import { test, expect } from '@playwright/test';

// Sans profil (onboarding passé via « Passer »), SeancePage redirige vers /bienvenue :
// c'est la garde attendue, on la vérifie plutôt que le contenu de la page.
test.describe('Séance', () => {
  test('redirects to onboarding when no profile', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Accès direct à /seance sans profil → retour à l'onboarding
    await page.goto('/seance');
    await expect(
      page.getByRole('heading', { name: 'Quel est ton objectif ?', level: 1 })
    ).toBeVisible({ timeout: 10000 });
  });
});
