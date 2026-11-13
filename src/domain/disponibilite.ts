import type { Accessoire, Equipment, Exercise } from './types';

export interface Disponibilite {
  materiel: readonly Equipment[];
  accessoires?: readonly Accessoire[];
}

/** Un exercice est disponible si son matériel (poids du corps toujours inclus) et ses accessoires le sont. */
export function exerciceDisponible(exercise: Exercise, dispo: Disponibilite): boolean {
  const materielOk = exercise.equipment === 'poids_du_corps' || dispo.materiel.includes(exercise.equipment);
  const accessoiresOk = (exercise.accessoires ?? []).every((a) => dispo.accessoires?.includes(a) ?? false);
  return materielOk && accessoiresOk;
}
