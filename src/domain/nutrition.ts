import type { Profile, Objectif, Level } from './types';

/** Niveaux d'activité (PAL - Physical Activity Level) pour le calcul TDEE. */
export const PAL = {
  sedentaire: 1.2,
  leger: 1.375,
  modere: 1.55,
  intense: 1.725,
  tres_intense: 1.9,
} as const;

export type PalKey = keyof typeof PAL;

/** Ajustement calorique selon l'objectif. */
export const AJUSTEMENT_OBJECTIF: Record<Objectif, number> = {
  prise_de_muscle: 300,
  seche: -300,
  force: 200,
  remise_en_forme: 0,
};

/** Répartition macros par défaut selon l'objectif (en % des calories). */
export const REPARTITION_MACROS_DEFAUT: Record<Objectif, { proteines: number; glucides: number; lipides: number }> = {
  prise_de_muscle: { proteines: 30, glucides: 45, lipides: 25 },
  seche: { proteines: 35, glucides: 35, lipides: 30 },
  force: { proteines: 30, glucides: 40, lipides: 30 },
  remise_en_forme: { proteines: 25, glucides: 50, lipides: 25 },
};

/** Masse grasse estimée par niveau (pour calcul masse maigre). */
export const MASSE_GRASSE_PAR_NIVEAU: Record<Level, number> = {
  debutant: 0.22,
  intermediaire: 0.18,
  confirme: 0.15,
};

/** Formule Mifflin-St Jeor pour BMR (kcal/jour). */
export function calculerBMR(profil: Pick<Profile, 'anneeNaissance'>, poidsKg: number, tailleCm: number, sexe: 'H' | 'F', now: Date = new Date()): number {
  const age = now.getFullYear() - profil.anneeNaissance;
  const base = 10 * poidsKg + 6.25 * tailleCm - 5 * age;
  return sexe === 'H' ? base + 5 : base - 161;
}

/** TDEE = BMR × PAL. */
export function calculerTDEE(bmr: number, pal: PalKey): number {
  return Math.round(bmr * PAL[pal]);
}

/** Calories cibles = TDEE + ajustement objectif. */
export function calculerCaloriesCibles(tdee: number, objectif: Objectif): number {
  return Math.round(tdee + AJUSTEMENT_OBJECTIF[objectif]);
}

/** Besoins en protéines (g/kg poids corps) selon objectif. */
export const PROTEINES_PAR_KG: Record<Objectif, number> = {
  prise_de_muscle: 2.0,
  seche: 2.3,
  force: 2.2,
  remise_en_forme: 1.6,
};

/** Calcule les objectifs nutritionnels complets. */
export function calculerObjectifsNutrition(
  profil: Profile,
  poidsKg: number,
  tailleCm: number,
  sexe: 'H' | 'F',
  pal: PalKey = 'modere',
  now: Date = new Date()
): { calories: number; proteinesG: number; glucidesG: number; lipidesG: number } {
  const bmr = calculerBMR(profil, poidsKg, tailleCm, sexe, now);
  const tdee = calculerTDEE(bmr, pal);
  const calories = calculerCaloriesCibles(tdee, profil.objectif);
  const proteinesG = Math.round(poidsKg * PROTEINES_PAR_KG[profil.objectif]);
  const repartition = REPARTITION_MACROS_DEFAUT[profil.objectif];
  const proteinesKcal = proteinesG * 4;
  const lipidesKcal = Math.round(calories * (repartition.lipides / 100));
  const lipidesG = Math.round(lipidesKcal / 9);
  const glucidesKcal = calories - proteinesKcal - lipidesKcal;
  const glucidesG = Math.max(0, Math.round(glucidesKcal / 4));

  return { calories, proteinesG, glucidesG, lipidesG };
}

/** Calcule les macros totaux d'un repas à partir de ses items et du catalogue d'aliments. */
export function calculerMacrosRepas(
  repas: { items: { alimentId: string; quantiteG: number }[] },
  catalogue: Readonly<Record<string, { caloriesPour100g: number; proteinesPour100g: number; glucidesPour100g: number; lipidesPour100g: number }>>
): { calories: number; proteinesG: number; glucidesG: number; lipidesG: number } {
  let calories = 0, proteinesG = 0, glucidesG = 0, lipidesG = 0;
  for (const item of repas.items) {
    const aliment = catalogue[item.alimentId];
    if (!aliment) continue;
    const ratio = item.quantiteG / 100;
    calories += aliment.caloriesPour100g * ratio;
    proteinesG += aliment.proteinesPour100g * ratio;
    glucidesG += aliment.glucidesPour100g * ratio;
    lipidesG += aliment.lipidesPour100g * ratio;
  }
  return {
    calories: Math.round(calories),
    proteinesG: Math.round(proteinesG * 10) / 10,
    glucidesG: Math.round(glucidesG * 10) / 10,
    lipidesG: Math.round(lipidesG * 10) / 10,
  };
}

/** Calcule les totaux quotidiens à partir de tous les repas du jour. */
export function calculerTotauxQuotidiens(
  repas: { items: { alimentId: string; quantiteG: number }[] }[],
  catalogue: Readonly<Record<string, { caloriesPour100g: number; proteinesPour100g: number; glucidesPour100g: number; lipidesPour100g: number }>>
): { calories: number; proteinesG: number; glucidesG: number; lipidesG: number } {
  return repas.reduce((totaux, repas) => {
    const macros = calculerMacrosRepas(repas, catalogue);
    return {
      calories: totaux.calories + macros.calories,
      proteinesG: Math.round((totaux.proteinesG + macros.proteinesG) * 10) / 10,
      glucidesG: Math.round((totaux.glucidesG + macros.glucidesG) * 10) / 10,
      lipidesG: Math.round((totaux.lipidesG + macros.lipidesG) * 10) / 10,
    };
  }, { calories: 0, proteinesG: 0, glucidesG: 0, lipidesG: 0 });
}

/** Pourcentage d'atteinte d'un objectif (0-100+, peut dépasser 100). */
export function pourcentageAtteinte(valeur: number, objectif: number): number {
  if (objectif <= 0) return 0;
  return Math.round((valeur / objectif) * 100);
}

/** Catégorie de progression pour affichage. */
export type CategorieProgression = 'deficit' | 'proche' | 'atteint' | 'excès';

export function categoriserProgression(pourcentage: number): CategorieProgression {
  if (pourcentage < 80) return 'deficit';
  if (pourcentage < 100) return 'proche';
  if (pourcentage <= 110) return 'atteint';
  return 'excès';
}