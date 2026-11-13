import { z } from 'zod';
import { estimerDureeMin } from './adaptation';
import { CONFIG } from './config';
import { exerciceDisponible, type Disponibilite } from './disponibilite';
import { ACCESSOIRES_LISTE, EQUIPEMENTS } from './exercices';
import { OBJECTIFS, NIVEAUX } from './onboarding';
import type { Accessoire, Equipment, Exercise, Level, Objectif, Programme, SeanceProgramme } from './types';

type Catalogue = Readonly<Record<string, Exercise>>;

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
