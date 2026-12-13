import { z } from 'zod';
import { estimerDureeMin } from './adaptation';
import { CONFIG } from './config';
import { exerciceDisponible, type Disponibilite } from './disponibilite';
import { ACCESSOIRES_LISTE, EQUIPEMENTS } from './exercices';
import { OBJECTIFS, NIVEAUX } from './onboarding';
import type { Accessoire, Equipment, Exercise, Level, Objectif, Programme, SeanceProgramme } from './types';

export type Catalogue = Readonly<Record<string, Exercise>>;

/** Un programme se joue en cycles de 4 semaines, répétables. */
export const CYCLE_SEMAINES = 4;

/** Schéma de validation (zod) d'un programme, y compris les exercices qui doivent exister dans le catalogue. */
export function programmeSchemaPour(catalogue: Catalogue) {
  const item = z
    .object({
      exerciseId: z.string().min(1),
      series: z.number().int().min(1).max(10),
      repsMin: z.number().int().min(1).max(300),
      repsMax: z.number().int().min(1).max(300),
      reposS: z.number().int().min(0).max(600),
      bloc: z.enum(['superset', 'circuit', 'finisher']).optional(),
    })
    .refine((i) => i.repsMin <= i.repsMax, { message: 'repsMin doit être ≤ repsMax', path: ['repsMax'] })
    .refine((i) => catalogue[i.exerciseId] !== undefined, {
      message: 'exercice inconnu',
      path: ['exerciseId'],
    });
  return z
    .object({
      id: z.string().min(1).max(80),
      nom: z.string().trim().min(2).max(60),
      description: z.string().trim().max(400),
      objectifs: z.array(z.enum(OBJECTIFS)).min(1),
      niveaux: z.array(z.enum(NIVEAUX)).min(1),
      joursMin: z.number().int().min(1).max(7),
      joursMax: z.number().int().min(1).max(7),
      seances: z
        .array(
          z.object({
            id: z.string().min(1).max(40),
            nom: z.string().trim().min(1).max(60),
            items: z.array(item).min(1).max(15),
          }),
        )
        .min(1)
        .max(7),
      personnalise: z.boolean().optional(),
    })
    .refine((p) => p.joursMin <= p.joursMax, {
      message: 'joursMin doit être ≤ joursMax',
      path: ['joursMax'],
    });
}

/** Valide un programme (lève une erreur détaillée sinon). */
export function validerProgramme(p: unknown, catalogue: Catalogue): Programme {
  return programmeSchemaPour(catalogue).parse(p);
}

const ORDRE: Equipment[] = ['poids_du_corps', 'elastique', 'halteres', 'barre', 'machine', 'lest'];

function exercicesDe(p: Programme, catalogue: Catalogue): Exercise[] {
  return p.seances.flatMap((s) =>
    s.items.map((i) => catalogue[i.exerciseId]).filter((e): e is Exercise => e !== undefined),
  );
}

/** Matériel et accessoires nécessaires pour jouer tout le programme (le poids du corps y figure s'il est utilisé). */
export function materielRequis(
  p: Programme,
  catalogue: Catalogue,
): { materiel: Equipment[]; accessoires: Accessoire[] } {
  const ex = exercicesDe(p, catalogue);
  return {
    materiel: EQUIPEMENTS.filter((m) => ex.some((e) => e.equipment === m)).sort(
      (a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b),
    ),
    accessoires: ACCESSOIRES_LISTE.filter((a) => ex.some((e) => e.accessoires?.includes(a))),
  };
}

/** Vrai si tous les exercices du programme sont réalisables avec le matériel déclaré. */
export function programmeCompatible(p: Programme, catalogue: Catalogue, dispo: Disponibilite): boolean {
  return p.seances.every((s) =>
    s.items.every((i) => {
      const e = catalogue[i.exerciseId];
      return e !== undefined && exerciceDisponible(e, dispo);
    }),
  );
}

export function dureeSeanceMin(
  s: SeanceProgramme,
  catalogue: Catalogue,
  echauffementMin: number = CONFIG.baseEchauffementMin,
): number {
  return Math.round(estimerDureeMin(s.items, catalogue, echauffementMin));
}

export function dureeProgrammeMin(p: Programme, catalogue: Catalogue): { min: number; max: number } {
  const d = p.seances.map((s) => dureeSeanceMin(s, catalogue));
  return { min: Math.min(...d), max: Math.max(...d) };
}

/** Muscles travaillés par une séance, dans l'ordre d'apparition. */
export function musclesSeance(s: SeanceProgramme, catalogue: Catalogue): string[] {
  return [...new Set(s.items.flatMap((i) => catalogue[i.exerciseId]?.muscles ?? []))];
}

export interface FiltresProgrammes {
  objectif?: Objectif;
  niveau?: Level;
  jours?: number;
  materiel?: Disponibilite;
  dureeMaxMin?: number;
}

export function filtrerProgrammes(
  programmes: readonly Programme[],
  f: FiltresProgrammes,
  catalogue: Catalogue,
): Programme[] {
  return programmes.filter(
    (p) =>
      (!f.objectif || p.objectifs.includes(f.objectif)) &&
      (!f.niveau || p.niveaux.includes(f.niveau)) &&
      (f.jours === undefined || (f.jours >= p.joursMin && f.jours <= p.joursMax)) &&
      (!f.materiel || programmeCompatible(p, catalogue, f.materiel)) &&
      (f.dureeMaxMin === undefined || dureeProgrammeMin(p, catalogue).max <= f.dureeMaxMin),
  );
}

/**
 * Cycle de 4 semaines : les séances se suivent dans l'ordre et reprennent au début quand elles sont épuisées.
 * Le nombre de jours est ramené dans la plage du programme.
 */
export function planifierCycle(p: Programme, jours: number): SeanceProgramme[][] {
  const j = Math.min(p.joursMax, Math.max(p.joursMin, jours));
  const n = p.seances.length;
  return Array.from({ length: CYCLE_SEMAINES }, (_, w) =>
    Array.from({ length: j }, (_, d) => p.seances[(w * j + d) % n] as SeanceProgramme),
  );
}

/** Copie indépendante, éditable : nouvel identifiant, marquée « personnalisé ». */
export function dupliquerProgramme(p: Programme, id: string, nom?: string): Programme {
  return { ...structuredClone(p), id, nom: nom ?? `${p.nom} (copie)`, personnalise: true };
}

/**
 * Génère un programme avec des exercices à partir du catalogue.
 * - Sélectionne les exercices correspondant à l'objectif et au niveau
 * - Filtre par matériel disponible
 * - Répartit les exercices en séances de 3-5 exercices chacune
 */
export function genererProgrammeAvecExercices(
  objectif: Objectif,
  niveau: Level,
  jours: number,
  materiel: Disponibilite,
  catalogue: Catalogue,
): Programme {
  // Mapping des objectifs vers les mouvements prioritaires
  const mouvementsParObjectif: Record<Objectif, string[]> = {
    prise_de_muscle: ['squat', 'fente', 'poussee_horizontale', 'poussee_verticale', 'tirage_horizontal', 'flexion_coude', 'extension_coude'],
    seche: ['squat', 'fente', 'poussee_horizontale', 'pompes', 'pompes_genoux', 'mountain_climbers', 'conditioning'],
    force: ['squat', 'fente', 'poussee_verticale', 'poussee_horizontale', 'tirage_vertical', 'tirage_horizontal', 'tirage_horizontal'],
    remise_en_forme: ['squat', 'pompes', 'fentes_arriere', 'planche', 'mountain_climbers', 'conditioning'],
  };

  // Filtrer les exercices disponibles
  const exercicesDisponibles = Object.values(catalogue).filter((ex) => exerciceDisponible(ex, materiel));

  // Sélectionner les mouvements prioritaires pour l'objectif
  const mouvements = mouvementsParObjectif[objectif];

  // Classer les exercices par pertinence pour l'objectif et le niveau
  const scores = exercicesDisponibles.map((ex) => {
    // Score basé sur le mouvement et l'équipement
    let score = 0;

    // Priorité aux mouvements de l'objectif
    if (mouvements.includes(ex.mouvement)) {
      score += 10 - mouvements.indexOf(ex.mouvement);
    }

    // Niveau : les débutants ont besoin d'exercices moins techniques
    if (niveau === 'debutant') {
      // Préférer les variantes poids du corps sans accessoires
      if (ex.equipment === 'poids_du_corps') score += 5;
      if (!ex.unilateral) score += 3;
      if (!ex.accessoires?.length) score += 2;
    } else if (niveau === 'intermediaire') {
      // Mix de matériaux mais accessibles
      if (ex.equipment === 'poids_du_corps' || ex.equipment === 'halteres' || ex.equipment === 'elastique') {
        score += 3;
      }
    } else {
      // Confirme peut utiliser tout le matériel
      score += 1;
    }

    // Bonus pour impact élevé si objectif seche
    if (objectif === 'seche' && ex.impact === 'eleve') score += 3;

    return { ex, score };
  });

  // Trier par score décroissant et prendre les meilleurs
  const meilleurs = scores.sort((a, b) => b.score - a.score).map((s) => s.ex);

  // Nombre d'exercices à sélectionner (4 par séance, 1 séance par jour)
  const nbExercices = jours * 4;
  const exercicesSelectionnes = meilleurs.slice(0, nbExercices);

  // Créer les séances en répartissant les exercices
  const seances: SeanceProgramme[] = [];
  const mots = ['push', 'pull', 'legs', 'upper', 'lower'] as const;
  type MotSeance = (typeof mots)[number];

  for (let i = 0; i < jours; i++) {
    const exercicesDeSeance = exercicesSelectionnes.slice(i * 4, (i + 1) * 4);
    // Compléter si pas assez d'exercices (dernière séance)
    if (exercicesDeSeance.length === 0) break;

    const items = exercicesDeSeance.map((ex) => ({
      exerciseId: ex.id,
      series: niveau === 'debutant' ? 3 : niveau === 'intermediaire' ? 3 : 4,
      repsMin: niveau === 'debutant' ? 12 : niveau === 'intermediaire' ? 10 : 8,
      repsMax: niveau === 'debutant' ? 15 : niveau === 'intermediaire' ? 15 : 12,
      reposS: 60,
    }));

    seances.push({
      id: (mots[i] as MotSeance | undefined) ?? `S${i + 1}`,
      nom: `Séance ${i + 1}`,
      items,
    });
  }

  // Si pas assez de séances, ajouter une de base
  if (seances.length === 0 && exercicesSelectionnes.length > 0) {
    seances.push({
      id: 'A',
      nom: 'Séance A',
      items: exercicesSelectionnes.slice(0, 4).map((ex) => ({
        exerciseId: ex.id,
        series: 3,
        repsMin: 12,
        repsMax: 15,
        reposS: 60,
      })),
    });
  }

  return {
    id: `auto_${Date.now()}`,
    nom: `Programme ${objectif.replace('_', ' ')} ${niveau}`,
    description: `Programme généré automatiquement pour ${objectif.replace('_', ' ')}. Adapté au niveau ${niveau}.`,
    objectifs: [objectif],
    niveaux: [niveau],
    joursMin: jours,
    joursMax: jours,
    seances,
    personnalise: true,
  };
}
