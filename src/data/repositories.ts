import { db, type FormaDB } from './db';
import type { Profile } from '@/domain/types';
import { ageBand } from '@/domain/age';

/** Interface commune : implémentation locale (Dexie) aujourd'hui, distante (Supabase) en phase 2. */
export interface ProfileRepository {
  get(): Promise<Profile | undefined>;
  save(profil: Profile): Promise<void>;
  clear(): Promise<void>;
}

export class MineurRefuseError extends Error {
  constructor() {
    super('mineur');
  }
}

export function createLocalProfileRepository(base: FormaDB = db): ProfileRepository {
  return {
    async get() {
      const ligne = await base.profile.get('moi');
      if (!ligne) return undefined;
      const profil: Partial<typeof ligne> = { ...ligne };
      delete profil.id;
      return profil as Profile;
    },
    async save(profil) {
      if (ageBand(profil.anneeNaissance) === null) throw new MineurRefuseError(); // rien n'est enregistré
      await base.profile.put({ ...profil, id: 'moi' });
    },
    async clear() {
      await base.profile.clear();
    },
  };
}

export const profileRepository: ProfileRepository = createLocalProfileRepository();
