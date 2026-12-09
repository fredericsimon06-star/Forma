import { db, type FormaDB } from './db';
import type { WorkoutSession } from '@/domain/types';

/** Interface commune : implémentation locale (Dexie) aujourd'hui, distante (Supabase) en phase 2. */
export interface SessionRepository {
  sauverSession(s: WorkoutSession): Promise<void>;
  supprimerSession(id: string): Promise<void>;
  trouverParDate(date: string): Promise<WorkoutSession | undefined>;
  toutes(): Promise<WorkoutSession[]>;
}

export function createLocalSessionRepository(base: FormaDB = db): SessionRepository {
  return {
    async sauverSession(s) {
      await base.sessions.put(s);
    },
    async supprimerSession(id) {
      await base.sessions.delete(id);
    },
    trouverParDate: (date) => base.sessions.where('date').equals(date).first(),
    toutes: () => base.sessions.toArray(),
  };
}

export const sessionRepository: SessionRepository = createLocalSessionRepository();