import { create } from 'zustand';
import { profileRepository, type ProfileRepository } from '@/data/repositories';
import type { Profile } from '@/domain/types';

const CLE_PASSE = 'forma.onboardingPasse';

/** Indique que l'utilisateur a choisi de passer l'onboarding (aucune donnée personnelle). */
export function onboardingPasse(): boolean {
  try {
    return localStorage.getItem(CLE_PASSE) === '1';
  } catch {
    return false;
  }
}
export function passerOnboarding(): void {
  try {
    localStorage.setItem(CLE_PASSE, '1');
  } catch {
    /* stockage indisponible : on continue sans */
  }
}

interface ProfilState {
  profil?: Profile;
  statut: 'chargement' | 'pret';
  charger: (repo?: ProfileRepository) => Promise<void>;
  enregistrer: (profil: Profile, repo?: ProfileRepository) => Promise<void>;
}

export const useProfil = create<ProfilState>((set) => ({
  statut: 'chargement',
  charger: async (repo = profileRepository) => {
    const profil = await repo.get();
    set({ profil, statut: 'pret' });
  },
  enregistrer: async (profil, repo = profileRepository) => {
    await repo.save(profil);
    set({ profil });
  },
}));
