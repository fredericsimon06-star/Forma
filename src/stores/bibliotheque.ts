import { useMemo } from 'react';
import { create } from 'zustand';
import { bibliothequeRepository, type BibliothequeRepository } from '@/data/bibliotheque';
import { construireCatalogue } from '@/data/catalogue';
import type { FichePerso } from '@/data/db';
import { EXERCICES_SEED, PROGRAMMES_SEED } from '@/data/seed';
import { construireExercicePerso, nouvelId, type BrouillonExercice } from '@/domain/exercices';
import { dupliquerProgramme, validerProgramme, type Catalogue } from '@/domain/programmes';
import type { Exercise, Programme } from '@/domain/types';

/** Levée quand on supprime un exercice encore utilisé par un programme personnalisé. */
export class ExerciceUtiliseError extends Error {
  constructor(public readonly programmes: string[]) {
    super('exercice_utilise');
  }
}

interface State {
  statut: 'chargement' | 'pret';
  exercicesPerso: Exercise[];
  fiches: Record<string, FichePerso>;
  programmesPerso: Programme[];
  charger: (repo?: BibliothequeRepository) => Promise<void>;
  creerExercice: (b: BrouillonExercice, repo?: BibliothequeRepository) => Promise<Exercise>;
  supprimerExercice: (id: string, repo?: BibliothequeRepository) => Promise<void>;
  sauverFiche: (f: FichePerso, repo?: BibliothequeRepository) => Promise<void>;
  enregistrerProgramme: (p: Programme, repo?: BibliothequeRepository) => Promise<Programme>;
  supprimerProgramme: (id: string, repo?: BibliothequeRepository) => Promise<void>;
  dupliquerProgramme: (source: Programme, repo?: BibliothequeRepository) => Promise<Programme>;
}

const catalogueActuel = (s: Pick<State, 'exercicesPerso' | 'fiches'>) =>
  construireCatalogue(EXERCICES_SEED, s.exercicesPerso, s.fiches);

export const useBibliotheque = create<State>((set, get) => ({
  statut: 'chargement',
  exercicesPerso: [],
  fiches: {},
  programmesPerso: [],
  charger: async (repo = bibliothequeRepository) => {
    const [exercicesPerso, fiches, programmesPerso] = await Promise.all([
      repo.exercicesPerso(),
      repo.fiches(),
      repo.programmesPerso(),
    ]);
    set({
      exercicesPerso,
      fiches: Object.fromEntries(fiches.map((f) => [f.exerciseId, f])),
      programmesPerso,
      statut: 'pret',
    });
  },
  creerExercice: async (b, repo = bibliothequeRepository) => {
    const { videoUrl, ...sansVideo } = construireExercicePerso(b);
    const e: Exercise = sansVideo;
    await repo.sauverExercice(e);
    // Le lien vidéo vit dans la fiche perso : on peut ainsi le modifier ou l'effacer comme pour les autres exercices.
    if (videoUrl) await repo.sauverFiche({ exerciseId: e.id, videoUrl });
    set((s) => ({
      exercicesPerso: [...s.exercicesPerso, e],
      fiches: videoUrl ? { ...s.fiches, [e.id]: { exerciseId: e.id, videoUrl } } : s.fiches,
    }));
    return e;
  },
  supprimerExercice: async (id, repo = bibliothequeRepository) => {
    const utilisateurs = get().programmesPerso.filter((p) =>
      p.seances.some((s) => s.items.some((i) => i.exerciseId === id)),
    );
    if (utilisateurs.length > 0) throw new ExerciceUtiliseError(utilisateurs.map((p) => p.nom));
    await repo.supprimerExercice(id);
    set((s) => ({
      exercicesPerso: s.exercicesPerso.filter((e) => e.id !== id),
      fiches: Object.fromEntries(Object.entries(s.fiches).filter(([k]) => k !== id)),
    }));
  },
  sauverFiche: async (f, repo = bibliothequeRepository) => {
    await repo.sauverFiche(f);
    const note = f.note?.trim();
    const videoUrl = f.videoUrl?.trim();
    set((s) => {
      const fiches = { ...s.fiches };
      if (!note && !videoUrl) delete fiches[f.exerciseId];
      else
        fiches[f.exerciseId] = {
          exerciseId: f.exerciseId,
          ...(note ? { note } : {}),
          ...(videoUrl ? { videoUrl } : {}),
        };
      return { fiches };
    });
  },
  enregistrerProgramme: async (p, repo = bibliothequeRepository) => {
    const valide = validerProgramme({ ...p, personnalise: true }, catalogueActuel(get()));
    await repo.sauverProgramme(valide);
    set((s) => ({
      programmesPerso: s.programmesPerso.some((x) => x.id === valide.id)
        ? s.programmesPerso.map((x) => (x.id === valide.id ? valide : x))
        : [...s.programmesPerso, valide],
    }));
    return valide;
  },
  supprimerProgramme: async (id, repo = bibliothequeRepository) => {
    await repo.supprimerProgramme(id);
    set((s) => ({ programmesPerso: s.programmesPerso.filter((p) => p.id !== id) }));
  },
  dupliquerProgramme: async (source, repo = bibliothequeRepository) =>
    get().enregistrerProgramme(dupliquerProgramme(source, nouvelId('perso')), repo),
}));

/** Catalogue d'exercices (seed + perso + liens vidéo), recalculé seulement quand les données changent. */
export function useCatalogue(): Catalogue {
  const exercicesPerso = useBibliotheque((s) => s.exercicesPerso);
  const fiches = useBibliotheque((s) => s.fiches);
  return useMemo(() => construireCatalogue(EXERCICES_SEED, exercicesPerso, fiches), [exercicesPerso, fiches]);
}

/** Programmes du catalogue puis programmes personnalisés. */
export function useProgrammes(): Programme[] {
  const perso = useBibliotheque((s) => s.programmesPerso);
  return useMemo(() => [...PROGRAMMES_SEED, ...perso], [perso]);
}
