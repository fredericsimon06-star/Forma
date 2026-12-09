import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Progression } from './Progression';
import { useProfil } from '@/stores/profile';
import { useCatalogue } from '@/stores/bibliotheque';
import { sessionRepository } from '@/data/sessions';
import type { Exercise } from '@/domain/types';
import type { Profile } from '@/domain/types';

vi.mock('@/stores/profile');
vi.mock('@/stores/bibliotheque');
vi.mock('@/data/sessions');

const fakeProfil: Profile = {
  anneeNaissance: 1990,
  level: 'intermediaire',
  materiel: [],
  seancesParSemaine: 3,
  reglageAge: 'auto',
  theme: 'clair',
  objectif: 'prise_de_muscle',
  accessoires: [],
  dureeMin: 45,
  parqAlerte: false,
};

const fakeCatalogue: Record<string, Exercise> = {
  squat_halteres: { id: 'squat_halteres', nom: 'Squat avec haltères', muscles: ['quadriceps'], equipment: 'halteres' as const, loadMode: 'charge_par_main' as const, unilateral: false, consignes: [], erreurs: [], variantes: {}, mouvement: 'squat' as const, impact: 'faible' as const, personnalise: false },
  pompes: { id: 'pompes', nom: 'Pompes', muscles: ['pectoraux'], equipment: 'poids_du_corps' as const, loadMode: 'reps_seules' as const, unilateral: false, consignes: [], erreurs: [], variantes: {}, mouvement: 'poussée_horizontale' as const, impact: 'faible' as const, personnalise: false },
};

const fakeSessions = [
  {
    id: 'session_1',
    date: '2026-12-01',
    templateId: 'A',
    items: [
      { exerciseId: 'squat_halteres', sets: [{ reps: 8, chargeKg: 60, done: true }] },
      { exerciseId: 'pompes', sets: [{ reps: 10, chargeKg: 0, done: true }] },
    ],
    finished: true,
  },
  {
    id: 'session_2',
    date: '2026-12-15',
    templateId: 'A',
    items: [
      { exerciseId: 'squat_halteres', sets: [{ reps: 9, chargeKg: 65, done: true }] },
      { exerciseId: 'pompes', sets: [{ reps: 11, chargeKg: 0, done: true }] },
    ],
    finished: true,
  },
];

describe('Progression', () => {
  it('affiche la vue de progression avec les données', async () => {
    vi.mocked(useProfil).mockReturnValue({ profil: fakeProfil });
    vi.mocked(useCatalogue).mockReturnValue(fakeCatalogue);
    vi.mocked(sessionRepository.toutes).mockResolvedValue(fakeSessions);

    render(<Progression />, { wrapper: MemoryRouter });
    await waitFor(() => {
      expect(screen.getByText('Tonnage total')).toBeInTheDocument();
    });
    expect(screen.getByText('Séances terminées')).toBeInTheDocument();
  });

  it('affiche l’état vide quand il n’y a pas de données', async () => {
    vi.mocked(useProfil).mockReturnValue({ profil: fakeProfil });
    vi.mocked(useCatalogue).mockReturnValue(fakeCatalogue);
    vi.mocked(sessionRepository.toutes).mockResolvedValue([]);

    render(<Progression />, { wrapper: MemoryRouter });
    await waitFor(() => {
      expect(screen.getByText('Tes graphiques apparaîtront après ta première séance.')).toBeInTheDocument();
    });
  });

  it('exécute l’exportation JSON', async () => {
    vi.mocked(useProfil).mockReturnValue({ profil: fakeProfil });
    vi.mocked(useCatalogue).mockReturnValue(fakeCatalogue);
    vi.mocked(sessionRepository.toutes).mockResolvedValue(fakeSessions);

    render(<Progression />, { wrapper: MemoryRouter });

    const exportButton = await screen.findByText('Exporter les données JSON');
    expect(exportButton).toBeInTheDocument();
  });
});
