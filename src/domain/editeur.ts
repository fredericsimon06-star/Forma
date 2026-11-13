import type { Exercise, Programme, SeanceProgramme, SessionTemplateItem } from './types';

const borne = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

/** Valeurs de départ d'un exercice ajouté : 3 séries, 8 à 12 répétitions (30 à 45 s si chronométré). */
export function itemParDefaut(exercise: Exercise): SessionTemplateItem {
  const chrono = exercise.loadMode === 'duree';
  return {
    exerciseId: exercise.id,
    series: 3,
    repsMin: chrono ? 30 : 8,
    repsMax: chrono ? 45 : 12,
    reposS: 60,
  };
}

/** Déplace un élément (glisser-déposer ou boutons monter/descendre). Indices hors limites : liste inchangée. */
export function deplacer<T>(liste: readonly T[], de: number, vers: number): T[] {
  if (de === vers || de < 0 || vers < 0 || de >= liste.length || vers >= liste.length) return [...liste];
  const copie = [...liste];
  const [x] = copie.splice(de, 1);
  copie.splice(vers, 0, x as T);
  return copie;
}

export function ajouterItem(
  items: readonly SessionTemplateItem[],
  exercise: Exercise,
): SessionTemplateItem[] {
  return [...items, itemParDefaut(exercise)];
}

export function supprimerItem(items: readonly SessionTemplateItem[], index: number): SessionTemplateItem[] {
  return items.filter((_, i) => i !== index);
}

/** Modifie un élément en gardant des valeurs cohérentes (bornes, repsMin ≤ repsMax). */
export function modifierItem(
  items: readonly SessionTemplateItem[],
  index: number,
  patch: Partial<Pick<SessionTemplateItem, 'series' | 'repsMin' | 'repsMax' | 'reposS' | 'bloc'>>,
): SessionTemplateItem[] {
  return items.map((it, i) => {
    if (i !== index) return it;
    const n = { ...it, ...patch };
    let repsMin = borne(n.repsMin, 1, 300);
    let repsMax = borne(n.repsMax, 1, 300);
    // On garde la valeur que l'utilisateur vient de modifier et on ajuste l'autre.
    if (repsMin > repsMax) {
      if (patch.repsMax !== undefined && patch.repsMin === undefined) repsMin = repsMax;
      else repsMax = repsMin;
    }
    return { ...n, series: borne(n.series, 1, 10), repsMin, repsMax, reposS: borne(n.reposS, 0, 600) };
  });
}

/** Remplace l'exercice d'un élément (autre matériel, même mouvement) en conservant séries, répétitions et repos. */
export function remplacerExercice(
  items: readonly SessionTemplateItem[],
  index: number,
  exerciseId: string,
): SessionTemplateItem[] {
  return items.map((it, i) => (i === index ? { ...it, exerciseId } : it));
}

const LETTRES = 'ABCDEFG';

export function ajouterSeance(p: Programme): Programme {
  const n = p.seances.length;
  if (n >= 7) return p;
  const id = LETTRES[n] ?? String(n + 1);
  const seance: SeanceProgramme = { id, nom: `Séance ${id}`, items: [] };
  return { ...p, seances: [...p.seances, seance], joursMax: Math.max(p.joursMax, Math.min(7, n + 1)) };
}

export function supprimerSeance(p: Programme, index: number): Programme {
  if (p.seances.length <= 1) return p;
  const seances = p.seances.filter((_, i) => i !== index);
  return { ...p, seances, joursMin: Math.min(p.joursMin, seances.length), joursMax: Math.min(p.joursMax, 7) };
}

export function modifierSeance(p: Programme, index: number, patch: Partial<SeanceProgramme>): Programme {
  return { ...p, seances: p.seances.map((s, i) => (i === index ? { ...s, ...patch } : s)) };
}
