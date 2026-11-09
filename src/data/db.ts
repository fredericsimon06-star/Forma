import Dexie, { type EntityTable } from 'dexie';
import type { Exercise, Profile, WorkoutSession } from '@/domain/types';

export interface ProfileRow extends Profile {
  id: 'moi';
}
export interface ProgramRow {
  id: string;
  nom: string;
  items: unknown[];
  personnalise: boolean;
}
export interface BodyMetricRow {
  id?: number;
  date: string;
  poidsKg?: number;
  mensurations?: Record<string, number>;
}

export class FormaDB extends Dexie {
  profile!: EntityTable<ProfileRow, 'id'>;
  exercises!: EntityTable<Exercise, 'id'>;
  programs!: EntityTable<ProgramRow, 'id'>;
  sessions!: EntityTable<WorkoutSession, 'id'>;
  bodyMetrics!: EntityTable<BodyMetricRow, 'id'>;

  constructor(nom = 'forma') {
    super(nom);
    this.version(1).stores({
      profile: 'id',
      exercises: 'id, equipment, mouvement',
      programs: 'id',
      sessions: 'id, date',
      bodyMetrics: '++id, date',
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
