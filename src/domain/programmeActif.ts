import type { ProgrammeId } from './onboarding';
import { programmeRecommande } from './onboarding';
import type { Profile } from './types';

/**
 * Choix du programme actif, par défaut celui recommandé au profil.
 * L'utilisateur peut changer à tout moment depuis l'accueil.
 */
export function programmeActifParDefaut(profil: Profile): ProgrammeId {
  return programmeRecommande({
    objectif: profil.objectif,
    level: profil.level,
    materiel: profil.materiel,
    seancesParSemaine: profil.seancesParSemaine,
  });
}