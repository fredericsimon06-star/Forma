import { render, screen } from '@testing-library/react';
import { App } from './App';
import { db } from '@/data/db';
import { fr } from '@/i18n/fr';
import { passerOnboarding, useProfil } from '@/stores/profile';

beforeEach(async () => {
  await db.effacerTout();
  localStorage.clear();
  useProfil.setState({ profil: undefined, statut: 'chargement' });
  window.history.pushState({}, '', '/');
});

describe('App', () => {
  it('envoie vers l’onboarding quand il n’y a pas de profil', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: fr.onboarding.objectif.titre })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: fr.onglets.navigation })).not.toBeInTheDocument();
  });

  it('affiche la barre d’onglets et l’accueil quand l’onboarding a été passé', async () => {
    passerOnboarding();
    render(<App />);
    expect(await screen.findByRole('heading', { name: fr.pages.aujourdhui.titre })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: fr.onglets.navigation })).toBeInTheDocument();
  });
});
