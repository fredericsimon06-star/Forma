import { render, screen } from '@testing-library/react';
import { ReglagesPage } from './ReglagesPage';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock des stores
vi.mock('@/stores/theme', () => ({
  useTheme: vi.fn((selector) => selector ? selector({ theme: 'auto', setTheme: vi.fn() }) : { theme: 'auto', setTheme: vi.fn() }),
  resoudreSombre: vi.fn(() => false),
  appliquerTheme: vi.fn(),
}));

vi.mock('@/stores/profile', () => ({
  useProfil: vi.fn((selector) => selector ? selector({ profil: undefined }) : { profil: undefined }),
}));

vi.mock('@/data/nutrition', () => ({
  nutritionRepository: {
    getAliments: vi.fn(),
    getRepas: vi.fn(),
    getObjectifs: vi.fn(),
  },
}));

vi.mock('@/data/repositories', () => ({
  profileRepository: {
    get: vi.fn(),
  },
}));

vi.mock('@/i18n/fr', () => ({
  fr: {
    pages: {
      reglages: {
        titre: 'Réglages',
        theme: 'Thème',
        auto: 'Automatique',
        clair: 'Clair',
        sombre: 'Sombre',
      },
    },
    progression: {
      export: { bouton: 'Exporter les données JSON' },
    },
    commun: { erreur: 'Une erreur est survenue.', chargement: 'Chargement…' },
    objectifs: { prise_de_muscle: 'Prise de muscle' },
    niveaux: { debutant: 'Débutant' },
    bibliotheque: { materiel: { poids_du_corps: 'Poids du corps' }, accessoires: { banc: 'Banc' } },
    adaptation: { zones: { epaules: 'Épaules' } },
  },
}));

vi.mock('@/ui/EnTete', () => ({
  EnTete: ({ titre }: { titre: string }) => <h1 data-testid="entete">{titre}</h1>,
}));

function renderReglagesPage() {
  return render(
    <BrowserRouter>
      <ReglagesPage />
    </BrowserRouter>
  );
}

describe('ReglagesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le titre Réglages', () => {
    renderReglagesPage();
    expect(screen.getByTestId('entete')).toHaveTextContent('Réglages');
  });

  it('affiche les boutons de thème', () => {
    renderReglagesPage();
    expect(screen.getByText('Automatique')).toBeInTheDocument();
    expect(screen.getByText('Clair')).toBeInTheDocument();
    expect(screen.getByText('Sombre')).toBeInTheDocument();
  });

  it('affiche la section accessibilité', () => {
    renderReglagesPage();
    expect(screen.getByText('Réduire les animations')).toBeInTheDocument();
  });

  it('affiche la section données RGPD', () => {
    renderReglagesPage();
    expect(screen.getByText('Export de tes données')).toBeInTheDocument();
    expect(screen.getByText('Import de données')).toBeInTheDocument();
    expect(screen.getByText('Supprimer toutes mes données')).toBeInTheDocument();
  });

  it('affiche les informations légales', () => {
    renderReglagesPage();
    expect(screen.getByText('FORMA')).toBeInTheDocument();
    expect(screen.getByText(/locale/i)).toBeInTheDocument();
  });
});