import Dexie, { type EntityTable } from 'dexie';
import type { Exercise, Profile, Programme, WorkoutSession, Aliment, Repas, ObjectifsNutrition } from '@/domain/types';

/** Note personnelle et lien vidéo choisis par l'utilisateur pour un exercice (du catalogue ou à lui). */
export interface FichePerso {
  exerciseId: string;
  note?: string;
  videoUrl?: string;
}

export interface ProfileRow extends Profile {
  id: 'moi';
}
export interface BodyMetricRow {
  id?: number;
  date: string;
  poidsKg?: number;
  mensurations?: Record<string, number>;
}
export interface NutritionObjectifsRow {
  id: 'objectifs';
  data: ObjectifsNutrition;
}

export class FormaDB extends Dexie {
  profile!: EntityTable<ProfileRow, 'id'>;
  exercises!: EntityTable<Exercise, 'id'>;
  programs!: EntityTable<Programme, 'id'>;
  fichesPerso!: EntityTable<FichePerso, 'exerciseId'>;
  sessions!: EntityTable<WorkoutSession, 'id'>;
  bodyMetrics!: EntityTable<BodyMetricRow, 'id'>;
  aliments!: EntityTable<Aliment, 'id'>;
  repas!: EntityTable<Repas, 'id'>;
  nutritionObjectifs!: EntityTable<NutritionObjectifsRow, 'id'>;

  constructor(nom = 'forma') {
    super(nom);
    this.version(1).stores({
      profile: 'id',
      exercises: 'id, equipment, mouvement',
      programs: 'id',
      sessions: 'id, date',
      bodyMetrics: '++id, date',
    });
    // v2 : notes et liens vidéo personnels
    this.version(2).stores({ fichesPerso: 'exerciseId' });
    // v3 : nutrition
    this.version(3).stores({
      aliments: 'id',
      repas: 'id, date, type',
      nutritionObjectifs: 'id',
    });
  }

  /** Suppression totale des données (droit à l'effacement). */
  async effacerTout(): Promise<void> {
    await this.transaction('rw', this.tables, async () => {
      await Promise.all(this.tables.map((t) => t.clear()));
    });
  }
}

export const db = new FormaDB();
