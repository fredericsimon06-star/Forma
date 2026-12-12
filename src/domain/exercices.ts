import { z } from 'zod';
import type { Exercise } from './types';

export const EQUIPEMENTS = ['poids_du_corps', 'halteres', 'elastique', 'barre', 'machine', 'lest'] as const;
export const LOAD_MODES = [
  'reps_seules',
  'charge_par_main',
  'charge_totale',
  'lest_ajoute',
  'assistance',
  'duree',
] as const;
export const ACCESSOIRES_LISTE = ['barre_traction', 'banc'] as const;
export const MUSCLES = [
  'pectoraux',
  'dos',
  'epaules',
  'biceps',
  'triceps',
  'avant_bras',
  'quadriceps',
  'ischios',
  'fessiers',
  'mollets',
  'abdos',
  'lombaires',
] as const;
export const MOUVEMENTS = [
  'squat',
  'fente',
  'charniere',
  'extension_hanche',
  'flexion_jambe',
  'poussee_horizontale',
  'poussee_verticale',
  'tirage_horizontal',
  'tirage_vertical',
  'flexion_coude',
  'extension_coude',
  'elevation_laterale',
  'gainage',
  'equilibre',
  'flexion_tronc',
  'rotation',
  'mollets',
  'conditioning',
] as const;

/** Seuls les liens http(s) sont acceptés (jamais javascript:, data:…). Chaîne vide = pas de lien. */
export function urlVideoValide(url: string): boolean {
  if (url === '') return true;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

const ids = z.array(z.string().min(1)).optional();
const lignes = z.array(z.string().trim().min(1).max(220)).max(8);

/** Valide une URL http(s) pour GIF (même logique que videoUrl). */
function urlGifValide(url: string): boolean {
  if (url === '') return true;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export const exerciceSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  nom: z.string().trim().min(2).max(80),
  muscles: z.array(z.enum(MUSCLES)).min(1),
  equipment: z.enum(EQUIPEMENTS),
  loadMode: z.enum(LOAD_MODES),
  unilateral: z.boolean(),
  videoUrl: z.string().max(500).refine(urlVideoValide, 'URL invalide').optional(),
  gifUrl: z.string().max(500).refine(urlGifValide, 'URL GIF invalide').optional(),
  consignes: lignes,
  erreurs: lignes,
  variantes: z.object({ plusFacile: ids, plusDifficile: ids, confortArticulaire: ids, sansImpact: ids }),
  mouvement: z.enum(MOUVEMENTS),
  impact: z.enum(['faible', 'eleve']),
  accessoires: z.array(z.enum(ACCESSOIRES_LISTE)).optional(),
  personnalise: z.boolean().optional(),
});

/** Identifiant unique, en minuscules sans tirets (compatible avec `exerciceSchema`). */
export function nouvelId(prefixe: string): string {
  const alea =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replaceAll('-', '')
      : Math.random().toString(16).slice(2) + Date.now().toString(16);
  return `${prefixe}_${alea}`;
}

export interface BrouillonExercice {
  nom: string;
  muscles: Exercise['muscles'];
  equipment: Exercise['equipment'];
  loadMode: Exercise['loadMode'];
  unilateral: boolean;
  mouvement: Exercise['mouvement'];
  impact: Exercise['impact'];
  accessoires: NonNullable<Exercise['accessoires']>;
  consignes: string[];
  erreurs: string[];
  videoUrl: string;
}

/** Mode de charge par défaut selon le matériel. */
export function loadModeParDefaut(equipment: Exercise['equipment']): Exercise['loadMode'] {
  if (equipment === 'halteres') return 'charge_par_main';
  if (equipment === 'barre' || equipment === 'machine') return 'charge_totale';
  if (equipment === 'lest') return 'lest_ajoute';
  return 'reps_seules';
}

export const brouillonExerciceVide = (): BrouillonExercice => ({
  nom: '',
  muscles: [],
  equipment: 'poids_du_corps',
  loadMode: 'reps_seules',
  unilateral: false,
  mouvement: 'squat',
  impact: 'faible',
  accessoires: [],
  consignes: [],
  erreurs: [],
  videoUrl: '',
});

/** Valide un brouillon (zod) et fabrique un exercice personnalisé. Lève une erreur si invalide. */
export function construireExercicePerso(b: BrouillonExercice): Exercise {
  const videoUrl = b.videoUrl.trim();
  return exerciceSchema.parse({
    id: nouvelId('perso'),
    nom: b.nom,
    muscles: b.muscles,
    equipment: b.equipment,
    loadMode: b.loadMode,
    unilateral: b.unilateral,
    ...(videoUrl ? { videoUrl } : {}),
    consignes: b.consignes.map((c) => c.trim()).filter(Boolean),
    erreurs: b.erreurs.map((c) => c.trim()).filter(Boolean),
    variantes: {},
    mouvement: b.mouvement,
    impact: b.impact,
    ...(b.accessoires.length ? { accessoires: b.accessoires } : {}),
    personnalise: true,
  });
}
