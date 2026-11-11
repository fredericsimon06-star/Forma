import type { Exercise, SetLog } from './types';

const arrondi2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Charge totale déplacée sur une répétition (affichage « kg par main → total »).
 * Haltères par main, exercice bilatéral : ×2. Unilatéral : une seule main travaille, ×1.
 */
export function chargeTotaleKg(set: SetLog, exercise: Exercise): number | undefined {
  if (set.chargeKg === undefined) return undefined;
  if (exercise.loadMode === 'charge_par_main' && !exercise.unilateral) return set.chargeKg * 2;
  return set.chargeKg;
}

/**
 * Tonnage d'une série en kg (répétitions × charge). Poids du corps seul et exercices chronométrés : 0
 * (leur volume se lit en répétitions / secondes). Lesté : poids de corps + lest ; assisté : poids de corps − assistance.
 * Le poids de corps est facultatif : sans lui, ces deux modes comptent 0 pour la part « corps ».
 */
export function tonnageSerie(set: SetLog, exercise: Exercise, poidsCorpsKg = 0): number {
  if (!set.done || set.reps === undefined || set.reps <= 0) return 0;
  const charge = set.chargeKg ?? 0;
  switch (exercise.loadMode) {
    case 'charge_par_main':
    case 'charge_totale':
      return arrondi2(set.reps * (chargeTotaleKg(set, exercise) ?? 0));
    case 'lest_ajoute':
      return arrondi2(set.reps * (poidsCorpsKg + charge));
    case 'assistance':
      return arrondi2(set.reps * Math.max(0, poidsCorpsKg - charge));
    case 'reps_seules':
    case 'duree':
      return 0;
  }
}

export interface VolumeSeance {
  tonnageKg: number;
  repetitions: number;
  series: number;
  dureeTravailS: number;
}

/** Volume d'une séance : seules les séries validées (done) comptent. Les exercices inconnus sont ignorés. */
export function volumeSeance(
  exercices: { exerciseId: string; sets: SetLog[] }[],
  catalogue: Readonly<Record<string, Exercise>>,
  poidsCorpsKg = 0,
): VolumeSeance {
  const v: VolumeSeance = { tonnageKg: 0, repetitions: 0, series: 0, dureeTravailS: 0 };
  for (const e of exercices) {
    const ex = catalogue[e.exerciseId];
    if (!ex) continue;
    for (const s of e.sets) {
      if (!s.done) continue;
      v.series += 1;
      v.tonnageKg += tonnageSerie(s, ex, poidsCorpsKg);
      v.repetitions += ex.loadMode === 'duree' ? 0 : (s.reps ?? 0);
      v.dureeTravailS += s.dureeS ?? 0;
    }
  }
  v.tonnageKg = arrondi2(v.tonnageKg);
  return v;
}
