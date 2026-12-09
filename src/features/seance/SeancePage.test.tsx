import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SeancePage } from './SeancePage';
import { useProfil } from '@/stores/profile';
import { useProgrammeActif } from '@/stores/programmeActif';
import { useCatalogue, useProgrammes } from '@/stores/bibliotheque';
import { useSeanceEnCours } from '@/stores/seance';
import type { Profile } from '@/domain/types';

vi.mock('@/stores/profile');
vi.mock('@/stores/programmeActif');
vi.mock('@/stores/bibliotheque');
vi.mock('@/stores/seance');

const fakeProfil: Profile = {
  level: 'debutant',
  objectif: 'prise_de_muscle',
  materiel: [],
  seancesParSemaine: 3,
  reglageAge: 'auto',
  anneeNaissance: 2000,
  theme: 'clair',
  accessoires: [],
  dureeMin: 45,
  parqAlerte: false,
};

const mockProgrammeActif = {
  programmeId: 'debutant_2j',
  date: '2026-12-09',
  weekIndex: 0,
};

const mockSeanceEnCoursInactive = {
  actif: false,
  items: [],
  templateItems: [],
  demarrerSeance: vi.fn(),
  terminerSeance: vi.fn(),
  annulerSeance: vi.fn(),
  mettreAJourSet: vi.fn(),
  ajouterSerie: vi.fn(),
  supprimerSerie: vi.fn(),
  remplacerExercice: vi.fn(),
};

const mockSeanceEnCoursActive = {
  actif: true,
  items: [],
  templateItems: [],
  demarrerSeance: vi.fn(),
  terminerSeance: vi.fn(),
  annulerSeance: vi.fn(),
  mettreAJourSet: vi.fn(),
  ajouterSerie: vi.fn(),
  supprimerSerie: vi.fn(),
  remplacerExercice: vi.fn(),
};

describe('SeancePage', () => {
  it('affiche la page de lancement de séance quand elle n’est pas active', () => {
    vi.mocked(useProfil).mockReturnValue({ profil: fakeProfil });
    vi.mocked(useProgrammeActif).mockReturnValue(mockProgrammeActif);
    vi.mocked(useCatalogue).mockReturnValue({});
    vi.mocked(useProgrammes).mockReturnValue([]);
    vi.mocked(useSeanceEnCours).mockReturnValue(mockSeanceEnCoursInactive);

    render(<SeancePage />, { wrapper: MemoryRouter });
    expect(screen.getByRole('heading', { name: 'Séance' })).toBeInTheDocument();
  });

  it('affiche la vue de la séance quand elle est active', async () => {
    vi.mocked(useProfil).mockReturnValue({ profil: fakeProfil });
    vi.mocked(useProgrammeActif).mockReturnValue(mockProgrammeActif);
    vi.mocked(useCatalogue).mockReturnValue({});
    vi.mocked(useProgrammes).mockReturnValue([]);
    vi.mocked(useSeanceEnCours).mockReturnValue(mockSeanceEnCoursActive);

    render(<SeancePage />, { wrapper: MemoryRouter });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Séance' })).toBeInTheDocument();
    });
  });
});
