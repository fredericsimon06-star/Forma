import { CONFIG, type ConfigAdaptation } from './config';
import { exerciceDisponible } from './disponibilite';
import type { Accessoire, AgeBand, Equipment, Exercise, SessionTemplateItem, SetLog } from './types';

export type RaisonMaintien =
  | 'aucune_serie'
  | 'objectif_non_atteint'
  | 'donnees_incompletes'
  | 'aucune_variante_disponible';

/** Suggestion de progression. Toujours modifiable : c'est l'utilisateur qui décide. */
export type Suggestion =
  | { type: 'augmenter_charge'; chargeKg: number; deltaKg: number }
  | { type: 'reduire_assistance'; chargeKg: number; deltaKg: number }
  | { type: 'variante_plus_difficile'; exerciseId: string }
  | { type: 'ajouter_lest'; chargeKg: number }
  | { type: 'augmenter_duree'; dureeS: number }
  | { type: 'maintenir'; raison: RaisonMaintien };

type ClePalier = keyof ConfigAdaptation['paliersKg'];
const arrondiQuart = (n: number) => Math.max(0.25, Math.round(n * 4) / 4);

/** Clé de palier selon le mode de charge et le matériel ; null si l'exercice n'évolue pas par la charge. */
export function clePalier(exercise: Exercise): ClePalier | null {
  if (exercise.loadMode === 'lest_ajoute') return 'lest';
  if (exercise.loadMode === 'assistance') return 'assistance';
  if (exercise.loadMode === 'charge_par_main' || exercise.loadMode === 'charge_totale') {
    return exercise.equipment === 'barre' || exercise.equipment === 'machine' || exercise.equipment === 'lest'
      ? exercise.equipment
      : 'halteres';
  }
  return null;
}

/** Palier de charge (kg) selon le matériel et la tranche d'âge effective : plus petit à partir de 50 ans. */
export function palierKg(cle: ClePalier, bande: AgeBand, config: ConfigAdaptation = CONFIG): number {
  return arrondiQuart(config.paliersKg[cle] * config.bandes[bande].facteurPalier);
}

function groupes(sets: SetLog[], exercise: Exercise): SetLog[][] {
  if (exercise.unilateral && sets.some((s) => s.cote !== undefined)) {
    return [sets.filter((s) => s.cote === 'G'), sets.filter((s) => s.cote === 'D')];
  }
  return [sets];
}

/** Toutes les séries prévues sont faites (de chaque côté si unilatéral) et atteignent repsMax (secondes si chronométré). */
function toutesAuMax(item: SessionTemplateItem, exercise: Exercise, faites: SetLog[]): boolean {
  const atteint = (s: SetLog) =>
    (exercise.loadMode === 'duree' ? (s.dureeS ?? 0) : (s.reps ?? 0)) >= item.repsMax;
  return groupes(faites, exercise).every((g) => g.length >= item.series && g.every(atteint));
}

function variantePlusDifficile(
  exercise: Exercise,
  catalogue: Readonly<Record<string, Exercise>>,
  dispo: { materiel: Equipment[]; accessoires: Accessoire[] },
): string | undefined {
  return (exercise.variantes.plusDifficile ?? []).find((id) => {
    const v = catalogue[id];
    return v !== undefined && exerciceDisponible(v, dispo);
  });
}

export interface EntreeProgression {
  item: SessionTemplateItem;
  exercise: Exercise;
  sets: SetLog[];
  bande: AgeBand;
  materiel: Equipment[];
  /** Accessoires disponibles (barre de traction, banc). Absent = aucun. */
  accessoires?: Accessoire[];
  catalogue: Readonly<Record<string, Exercise>>;
  config?: ConfigAdaptation;
}

/**
 * Double progression.
 * - Chargé (haltères, barre, machine, lest) : si TOUTES les séries atteignent repsMax → +1 palier sur la charge
 *   de référence (la plus lourde des séries validées) ; sinon on garde la charge.
 * - Assisté : on réduit l'assistance d'un palier (charge de référence = la moins aidée).
 * - Poids du corps / chronométré : variante plus difficile disponible, sinon lest (ou +secondes pour le chronométré).
 */
export function proposerProgression(e: EntreeProgression): Suggestion {
  const config = e.config ?? CONFIG;
  const faites = e.sets.filter((s) => s.done);
  if (faites.length === 0) return { type: 'maintenir', raison: 'aucune_serie' };
  if (!toutesAuMax(e.item, e.exercise, faites)) return { type: 'maintenir', raison: 'objectif_non_atteint' };

  const cle = clePalier(e.exercise);
  const charges = faites.map((s) => s.chargeKg).filter((c): c is number => c !== undefined);

  if (e.exercise.loadMode === 'assistance') {
    if (charges.length > 0 && Math.min(...charges) > 0) {
      const ref = Math.min(...charges);
      const pas = palierKg('assistance', e.bande, config);
      return { type: 'reduire_assistance', chargeKg: Math.max(0, ref - pas), deltaKg: Math.min(pas, ref) };
    }
    if (charges.length === 0) return { type: 'maintenir', raison: 'donnees_incompletes' };
    // assistance déjà nulle : on passe à la logique poids du corps
  } else if (cle !== null) {
    if (charges.length === 0 && e.exercise.loadMode !== 'lest_ajoute')
      return { type: 'maintenir', raison: 'donnees_incompletes' };
    const ref = charges.length > 0 ? Math.max(...charges) : 0;
    const pas = palierKg(cle, e.bande, config);
    return { type: 'augmenter_charge', chargeKg: ref + pas, deltaKg: pas };
  }

  const variante = variantePlusDifficile(e.exercise, e.catalogue, {
    materiel: e.materiel,
    accessoires: e.accessoires ?? [],
  });
  if (variante) return { type: 'variante_plus_difficile', exerciseId: variante };
  if (e.exercise.loadMode === 'duree')
    return { type: 'augmenter_duree', dureeS: e.item.repsMax + config.incrementDureeS };
  if (e.materiel.includes('lest')) return { type: 'ajouter_lest', chargeKg: config.lestInitialKg };
  return { type: 'maintenir', raison: 'aucune_variante_disponible' };
}
