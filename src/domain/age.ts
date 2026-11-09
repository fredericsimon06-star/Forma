import type { AgeBand } from './types';

export const AGE_MINIMUM = 18;

export function ageFromBirthYear(anneeNaissance: number, now: Date = new Date()): number {
  return now.getFullYear() - anneeNaissance;
}

/** Retourne null si moins de 18 ans (accès refusé, rien n'est enregistré). */
export function ageBand(anneeNaissance: number, now: Date = new Date()): AgeBand | null {
  const age = ageFromBirthYear(anneeNaissance, now);
  if (age < AGE_MINIMUM) return null;
  if (age < 30) return '18-29';
  if (age < 40) return '30-39';
  if (age < 50) return '40-49';
  if (age < 60) return '50-59';
  return '60+';
}
