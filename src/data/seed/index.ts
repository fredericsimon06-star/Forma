import { z } from 'zod';
import { exerciceSchema } from '@/domain/exercices';
import { programmeSchemaPour } from '@/domain/programmes';
import type { Exercise, Programme } from '@/domain/types';
import exercicesBrut from './exercices.json';
import programmesBrut from './programmes.json';

/** Données de départ, validées au chargement (une erreur de seed est détectée par les tests et à l'exécution). */
export const EXERCICES_SEED: Exercise[] = z.array(exerciceSchema).parse(exercicesBrut);
export const CATALOGUE_SEED: Readonly<Record<string, Exercise>> = Object.fromEntries(
  EXERCICES_SEED.map((e) => [e.id, e]),
);
export const PROGRAMMES_SEED: Programme[] = z
  .array(programmeSchemaPour(CATALOGUE_SEED))
  .parse(programmesBrut);
