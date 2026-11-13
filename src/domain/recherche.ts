import { exerciceDisponible, type Disponibilite } from './disponibilite';
import type { Equipment, Exercise } from './types';

/** Minuscules sans accents : « Épaules » et « epaules » se valent. */
export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export interface FiltresExercices {
  texte?: string;
  equipment?: Equipment;
  muscle?: string;
  mouvement?: string;
  disponibles?: Disponibilite;
  personnaliseSeul?: boolean;
}

/**
 * Recherche par nom, muscle, matériel ou mouvement. Chaque mot saisi doit être trouvé quelque part.
 * `libelles` ajoute les textes français affichés (muscles, matériel, mouvement) pour que « pectoraux » ou « haltères » marchent.
 */
export function rechercherExercices(
  exercices: readonly Exercise[],
  f: FiltresExercices,
  libelles?: (e: Exercise) => string[],
): Exercise[] {
  const mots = normaliser(f.texte ?? '')
    .split(/\s+/)
    .filter(Boolean);
  const res = exercices.filter((e) => {
    if (f.equipment && e.equipment !== f.equipment) return false;
    if (f.muscle && !e.muscles.includes(f.muscle as Exercise['muscles'][number])) return false;
    if (f.mouvement && e.mouvement !== f.mouvement) return false;
    if (f.personnaliseSeul && !e.personnalise) return false;
    if (f.disponibles && !exerciceDisponible(e, f.disponibles)) return false;
    if (mots.length === 0) return true;
    const meule = normaliser(
      [e.nom, ...e.muscles, e.mouvement, e.equipment, ...(libelles?.(e) ?? [])]
        .join(' ')
        .replaceAll('_', ' '),
    );
    return mots.every((m) => meule.includes(m));
  });
  const debut = mots[0] ?? '';
  const score = (e: Exercise) => (debut && normaliser(e.nom).startsWith(debut) ? 0 : 1);
  return res.sort((a, b) => score(a) - score(b) || a.nom.localeCompare(b.nom, 'fr'));
}

const ORDRE_MATERIEL: Equipment[] = ['poids_du_corps', 'elastique', 'halteres', 'barre', 'machine', 'lest'];

/** Même mouvement, autre exercice : base du remplacement inter-matériel. Triées par matériel puis par nom. */
export function alternativesMemeMouvement(
  exercice: Exercise,
  catalogue: Readonly<Record<string, Exercise>>,
  dispo?: Disponibilite,
): Exercise[] {
  return Object.values(catalogue)
    .filter(
      (e) =>
        e.id !== exercice.id &&
        e.mouvement === exercice.mouvement &&
        (!dispo || exerciceDisponible(e, dispo)),
    )
    .sort(
      (a, b) =>
        ORDRE_MATERIEL.indexOf(a.equipment) - ORDRE_MATERIEL.indexOf(b.equipment) ||
        a.nom.localeCompare(b.nom, 'fr'),
    );
}
