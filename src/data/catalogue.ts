import type { FichePerso } from './db';
import type { Exercise } from '@/domain/types';

/** Catalogue complet : exercices du seed + exercices perso, avec le lien vidéo choisi par l'utilisateur. */
export function construireCatalogue(
  seed: readonly Exercise[],
  perso: readonly Exercise[],
  fiches: Readonly<Record<string, FichePerso>>,
): Record<string, Exercise> {
  const res: Record<string, Exercise> = {};
  for (const e of [...seed, ...perso]) {
    const video = fiches[e.id]?.videoUrl;
    res[e.id] = video ? { ...e, videoUrl: video } : e;
  }
  return res;
}
