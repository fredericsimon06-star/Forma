import { render, screen } from '@testing-library/react';
import { App } from './App';
import { db } from '@/data/db';
import { fr } from '@/i18n/fr';
import { passerOnboarding, onboardingPasse, useProfil } from '@/stores/profile';

beforeEach(async () => {
  await db.effacerTout();
  localStorage.clear();
  useProfil.setState({ profil: undefined, statut: 'chargement' });
  window.history.pushState({}, '', '/');
});

describe('App', () => {
  it('envoie vers l\'onboarding quand il n\'y a pas de profil', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: fr.onboarding.objectif.titre })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: fr.onglets.navigation })).not.toBeInTheDocument();
  });

  it('affiche la barre d\'onglets et l\'accueil quand l\'onboarding a été passé', async () => {
    passerOnboarding();
    console.log('After passerOnboarding, onboardingPasse():', onboardingPasse());
    console.log('localStorage.getItem:', localStorage.getItem('forma.onboardingPasse'));
    render(<App />);
    // The h1 in AccueilPage uses fr.aujourdhui.titre (not fr.pages.aujourdhui.titre - different apostrophe char)
    expect(await screen.findByRole('heading', { name: fr.aujourdhui.titre, level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: fr.onglets.navigation })).toBeInTheDocument();
  });
});