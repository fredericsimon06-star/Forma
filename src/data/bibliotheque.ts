import { db, type FichePerso, type FormaDB } from './db';
import { exerciceSchema, urlVideoValide } from '@/domain/exercices';
import type { Exercise, Programme } from '@/domain/types';

export class FicheInvalideError extends Error {
  constructor(public readonly champ: 'videoUrl' | 'note') {
    super(`fiche_invalide_${champ}`);
  }
}

export const NOTE_MAX = 2000;

/** Interface commune : implémentation locale (Dexie) aujourd'hui, distante (Supabase) en phase 2. */
export interface BibliothequeRepository {
  exercicesPerso(): Promise<Exercise[]>;
  sauverExercice(e: Exercise): Promise<void>;
  supprimerExercice(id: string): Promise<void>;
  fiches(): Promise<FichePerso[]>;
  /** Enregistre la note et le lien vidéo ; une fiche vide est supprimée. */
  sauverFiche(f: FichePerso): Promise<void>;
  programmesPerso(): Promise<Programme[]>;
  sauverProgramme(p: Programme): Promise<void>;
  supprimerProgramme(id: string): Promise<void>;
}

export function createLocalBibliothequeRepository(base: FormaDB = db): BibliothequeRepository {
  return {
    exercicesPerso: () => base.exercises.toArray(),
    async sauverExercice(e) {
      await base.exercises.put(exerciceSchema.parse({ ...e, personnalise: true }));
    },
    async supprimerExercice(id) {
      await base.transaction('rw', base.exercises, base.fichesPerso, async () => {
        await base.exercises.delete(id);
        await base.fichesPerso.delete(id);
      });
    },
    fiches: () => base.fichesPerso.toArray(),
    async sauverFiche(f) {
      const note = f.note?.trim() ?? '';
      const videoUrl = f.videoUrl?.trim() ?? '';
      if (!urlVideoValide(videoUrl)) throw new FicheInvalideError('videoUrl');
      if (note.length > NOTE_MAX) throw new FicheInvalideError('note');
      if (!note && !videoUrl) {
        await base.fichesPerso.delete(f.exerciseId);
        return;
      }
      await base.fichesPerso.put({
        exerciseId: f.exerciseId,
        ...(note ? { note } : {}),
        ...(videoUrl ? { videoUrl } : {}),
      });
    },
    programmesPerso: () => base.programs.toArray(),
    async sauverProgramme(p) {
      await base.programs.put({ ...p, personnalise: true });
    },
    async supprimerProgramme(id) {
      await base.programs.delete(id);
    },
  };
}

export const bibliothequeRepository: BibliothequeRepository = createLocalBibliothequeRepository();
