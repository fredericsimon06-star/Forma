import { test, expect } from '@playwright/test';

// Les options des étapes sont des <input> radio/checkbox sr-only dans des <label> :
// on clique le libellé visible (getByText exact) qui bascule l'input nativement.
// Chaque étape est attendue via son titre h1 pour éviter de cliquer pendant une transition.
test.describe('Onboarding', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/bienvenue');
    await page.waitForLoadState('networkidle');
  });

  test('completes full onboarding flow', async ({ page }) => {
    // Étape 1 : objectif
    await expect(page.getByRole('heading', { name: 'Quel est ton objectif ?', level: 1 })).toBeVisible({ timeout: 10000 });
    await page.getByText('Prise de muscle', { exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    // Étape 2 : niveau
    await expect(page.getByRole('heading', { name: 'Quel est ton niveau ?', level: 1 })).toBeVisible();
    await page.getByText('Débutant', { exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    // Étape 3 : matériel (cases à cocher)
    await expect(page.getByRole('heading', { name: 'De quel matériel disposes-tu ?', level: 1 })).toBeVisible();
    await page.getByText('Poids du corps', { exact: true }).click();
    await page.getByText('Haltères', { exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    // Étape 4 : profil (les textes i18n utilisent l'apostrophe typographique ’)
    await expect(page.getByRole('heading', { name: 'Parle-nous un peu de toi', level: 1 })).toBeVisible();
    await page.fill('input[id="annee"]', '1990');
    await page.getByText('3', { exact: true }).click();
    await page.getByText('45 min', { exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    // Étape 5 : PARQ (3 questions Oui/Non)
    await expect(page.getByRole('heading', { name: 'Un point santé rapide', level: 1 })).toBeVisible();
    await page.getByText('Non', { exact: true }).first().click();
    await page.getByText('Non', { exact: true }).nth(1).click();
    await page.getByText('Non', { exact: true }).nth(2).click();
    await page.getByRole('button', { name: 'Voir mon récapitulatif' }).click();

    // Récapitulatif
    await expect(page.getByRole('heading', { name: 'Ton récapitulatif', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Commencer' }).click();

    // Atterrissage sur l'accueil (barre de navigation + titre)
    await expect(page.locator('nav')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h1')).toContainText('Aujourd');
  });

  test('rejects users under 18', async ({ page }) => {
    const currentYear = new Date().getFullYear();
    const minorYear = currentYear - 17;

    // Étapes 1 à 3 (chaque étape attendue avant de cliquer)
    await expect(page.getByRole('heading', { name: 'Quel est ton objectif ?', level: 1 })).toBeVisible({ timeout: 10000 });
    await page.getByText('Prise de muscle', { exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    await expect(page.getByRole('heading', { name: 'Quel est ton niveau ?', level: 1 })).toBeVisible();
    await page.getByText('Débutant', { exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    await expect(page.getByRole('heading', { name: 'De quel matériel disposes-tu ?', level: 1 })).toBeVisible();
    await page.getByText('Poids du corps', { exact: true }).click();
    await page.getByText('Haltères', { exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    // Étape 4 : année mineure → accès refusé, rien n'est enregistré
    await expect(page.getByRole('heading', { name: 'Parle-nous un peu de toi', level: 1 })).toBeVisible();
    await page.fill('input[id="annee"]', String(minorYear));
    await page.getByRole('button', { name: 'Continuer' }).click();

    await expect(page.getByRole('heading', { name: /réservé aux personnes de 18 ans/ })).toBeVisible({ timeout: 10000 });
  });
});