import type { Exercise, SetLog } from './types';
import { chargeTotaleKg } from './volume';

/** Au-delà de 12 répétitions, la formule d'Epley n'est plus fiable : on n'estime pas. */
export const REPS_MAX_EPLEY = 12;

const arrondi1 = (n: number) => Math.round(n * 10) / 10;

/** 1RM estimé (Epley) : charge × (1 + reps / 30). Retourne null si les données sont invalides ou peu fiables. */
export function epley(chargeKg: number, reps: number): number | null {
  if (!(chargeKg > 0) || !Number.isInteger(reps) || reps < 1 || reps > REPS_MAX_EPLEY) return null;
  return arrondi1(reps === 1 ? chargeKg : chargeKg * (1 + reps / 30));
}

/** Meilleur 1RM estimé d'une liste de séries validées (charge totale, ou charge ajoutée pour le lest). */
export function meilleur1RM(sets: SetLog[], exercise: Exercise): number | null {
  if (
    exercise.loadMode === 'reps_seules' ||
    exercise.loadMode === 'duree' ||
    exercise.loadMode === 'assistance'
  )
    return null;
  let meilleur: number | null = null;
  for (const s of sets) {
    if (!s.done || s.reps === undefined) continue;
    const charge = chargeTotaleKg(s, exercise);
    if (charge === undefined) continue;
    const rm = epley(charge, s.reps);
    if (rm !== null && (meilleur === null || rm > meilleur)) meilleur = rm;
  }
  return meilleur;
}
