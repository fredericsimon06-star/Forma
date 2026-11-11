import { z } from 'zod';
import brut from '@/data/config-adaptation.json';
import type { ZoneGene } from './types';

export const ZONES_GENE = [
  'epaules',
  'dos',
  'genoux',
  'hanches',
  'coudes',
  'poignets',
  'chevilles',
] as const satisfies readonly ZoneGene[];

const entier = z.number().int().positive();
const bande = z.object({
  echauffementMin: entier,
  mobilite: z.boolean(),
  zonesMobilite: z.array(z.enum(ZONES_GENE)),
  reposSupplementaireS: z.object({ lourd: z.number().int().min(0), autre: z.number().int().min(0) }),
  volumeFacteur: z.number().gt(0).max(1.5),
  deloadSemaines: z.tuple([entier, entier]).nullable(),
  recuperationH: entier.nullable(),
  confortArticulaire: z.boolean(),
  remplacerImpactEleve: z.boolean(),
  exerciceEquilibre: z.boolean(),
  dureeMaxMin: entier.nullable(),
  facteurPalier: z.number().gt(0).max(1),
});
const niveau = z.object({ seriesBase: entier, repsMin: entier, repsMax: entier, seriesMax: entier });
const zones = Object.fromEntries(ZONES_GENE.map((z_) => [z_, z.array(z.string())])) as Record<
  ZoneGene,
  z.ZodArray<z.ZodString>
>;

export const configAdaptationSchema = z.object({
  version: z.number().int(),
  baseEchauffementMin: entier,
  secondesParSerie: entier,
  minExercices: entier,
  mouvementsFondamentaux: z.array(z.string()),
  equilibre: z.object({
    mouvements: z.array(z.string()).min(1),
    series: entier,
    reposS: entier,
    reps: z.tuple([entier, entier]),
    dureeS: z.tuple([entier, entier]),
  }),
  zonesGene: z.object(zones),
  ressenti: z.object({ fenetre: entier, seuilTropDur: entier, seuilGenesZone: entier }),
  niveaux: z.object({ debutant: niveau, intermediaire: niveau, confirme: niveau }),
  paliersKg: z.object({
    halteres: z.number().positive(),
    barre: z.number().positive(),
    machine: z.number().positive(),
    lest: z.number().positive(),
    assistance: z.number().positive(),
  }),
  incrementDureeS: entier,
  lestInitialKg: z.number().positive(),
  bandes: z.object({ '18-29': bande, '30-39': bande, '40-49': bande, '50-59': bande, '60+': bande }),
});

export type ConfigAdaptation = z.infer<typeof configAdaptationSchema>;

/** Valide une configuration (lève une erreur détaillée si elle est invalide). */
export const validerConfig = (valeur: unknown): ConfigAdaptation => configAdaptationSchema.parse(valeur);

/** Configuration par défaut, modifiable dans `src/data/config-adaptation.json` sans toucher au code. */
export const CONFIG: ConfigAdaptation = validerConfig(brut);
