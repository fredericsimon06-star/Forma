import { render, screen } from '@testing-library/react';
import { App } from './App';
import { fr } from '@/i18n/fr';

describe('App', () => {
  it('affiche la barre d’onglets et la page d’accueil', async () => {
    render(<App />);
    expect(screen.getByRole('navigation', { name: fr.onglets.navigation })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: fr.pages.aujourdhui.titre })).toBeInTheDocument();
  });
});
