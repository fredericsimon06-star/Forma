import type { Exercise } from '@/domain/types';
import { fr } from './fr';

const lib = (table: Record<string, string>, cle: string) => table[cle] ?? cle;

export const libelleMuscle = (m: string) => lib(fr.bibliotheque.muscles, m);
export const libelleMouvement = (m: string) => lib(fr.bibliotheque.mouvements, m);

/** Textes français d'un exercice (matériel, muscles, mouvement, accessoires) : sert à la recherche. */
export function libellesExercice(e: Exercise): string[] {
  return [
    lib(fr.bibliotheque.materiel, e.equipment),
    ...e.muscles.map(libelleMuscle),
    libelleMouvement(e.mouvement),
    ...(e.accessoires ?? []).map((a) => lib(fr.bibliotheque.accessoires, a)),
  ];
}
