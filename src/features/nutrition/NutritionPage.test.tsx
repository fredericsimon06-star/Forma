import { render, screen } from '@testing-library/react';
import { NutritionPage } from './NutritionPage';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock des stores
vi.mock('@/stores/nutrition', () => ({
  useAliments: vi.fn((selector) => selector ? selector({ aliments: [], charger: vi.fn() }) : { aliments: [], charger: vi.fn() }),
  useRepas: vi.fn((selector) => selector ? selector({ repasParDate: {}, charger: vi.fn() }) : { repasParDate: {}, charger: vi.fn() }),
  useObjectifsNutrition: vi.fn((selector) => selector ? selector({ objectifs: undefined, charger: vi.fn() }) : { objectifs: undefined, charger: vi.fn() }),
  useCatalogueAliments: vi.fn((selector) => selector ? selector({}) : {}),
  TYPES_REPAS: [
    { id: 'petit_dejeuner', label: 'Petit-déjeuner', ordre: 0 },
    { id: 'dejeuner', label: 'Déjeuner', ordre: 1 },
    { id: 'diner', label: 'Dîner', ordre: 2 },
    { id: 'collation', label: 'Collation', ordre: 3 },
  ],
}));

vi.mock('@/i18n/fr', () => ({
  fr: {
    nutrition: {
      titre: 'Nutrition',
      vide: 'Aucun repas enregistré pour aujourd\'hui.',
      objectifs: { titre: 'Objectifs quotidiens', calculer: 'Calculer automatiquement' },
      ajouter: 'Ajouter un aliment',
      macros: { progression: 'Progression' },
      repas: { petit_dejeuner: 'Petit-déjeuner', dejeuner: 'Déjeuner', diner: 'Dîner', collation: 'Collation', total: 'Total du repas' },
    },
    commun: { chargement: 'Chargement…' },
  },
}));

vi.mock('@/ui/EnTete', () => ({
  EnTete: ({ titre }: { titre: string }) => <h1 data-testid="entete">{titre}</h1>,
}));

vi.mock('@/ui/Icones', () => ({
  IconeNutrition: () => <svg data-testid="icone-nutrition" />,
}));

function renderNutritionPage() {
  return render(
    <BrowserRouter>
      <NutritionPage />
    </BrowserRouter>
  );
}

describe('NutritionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le titre Nutrition', () => {
    renderNutritionPage();
    expect(screen.getByTestId('entete')).toHaveTextContent('Nutrition');
  });

  it('affiche le message vide quand aucun repas ni objectifs', () => {
    renderNutritionPage();
    expect(screen.getByText('Aucun repas enregistré pour aujourd\'hui.')).toBeInTheDocument();
  });

  it('affiche le bouton pour calculer les objectifs', () => {
    renderNutritionPage();
    expect(screen.getByText('Calculer automatiquement')).toBeInTheDocument();
  });

  it('affiche l\'icône nutrition', () => {
    renderNutritionPage();
    expect(screen.getByTestId('icone-nutrition')).toBeInTheDocument();
  });
});