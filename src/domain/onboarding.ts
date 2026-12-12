import { z } from 'zod';
import { ageBand } from './age';
import type { Accessoire, DureeMin, Equipment, Level, Objectif, Profile } from './types';

export const OBJECTIFS = [
  'prise_de_muscle',
  'seche',
  'force',
  'remise_en_forme',
] as const satisfies readonly Objectif[];
export const NIVEAUX = ['debutant', 'intermediaire', 'confirme'] as const satisfies readonly Level[];
export const MATERIELS = [
  'poids_du_corps',
  'halteres',
  'elastique',
  'barre',
  'machine',
] as const satisfies readonly Equipment[];
export const ACCESSOIRES = ['barre_traction', 'banc'] as const satisfies readonly Accessoire[];
export const DUREES = [30, 45, 60, 75] as const satisfies readonly DureeMin[];
export const SEANCES = [2, 3, 4, 5, 6] as const;
export const PARQ_CLES = ['douleur_thoracique', 'vertiges', 'probleme_cardiaque'] as const;
export type ParqCle = (typeof PARQ_CLES)[number];
export const ANNEE_MIN = 1900;

export type ProgrammeId =
  | 'debutant_2j'
  | 'full_body_3j'
  | 'upper_lower_4j'
  | 'ppl_5_6j'
  | 'seche_3j'
  | 'haut_du_corps_domicile'
  | 'glutes_focus'
  | 'body_sculpt_femme'
  | 'post_partum';

/** Réponses en cours de saisie. Vit uniquement en mémoire tant que le profil n'est pas validé. */
export interface Brouillon {
  // Nouveau champ pour le sexe et la situation post-partum
  sexe?: 'femme' | 'homme';
  postPartumPhase?: 'pre' | 'post' | undefined;
  objectif?: Objectif;
  level?: Level;
  materiel: Equipment[];
  accessoires: Accessoire[];
  anneeNaissance?: number;
  seancesParSemaine: number;
  dureeMin: DureeMin;
  parq: Partial<Record<ParqCle, boolean>>;
}

export const brouillonVide = (): Brouillon => ({
  materiel: ['poids_du_corps'],
  accessoires: [],
  seancesParSemaine: 3,
  dureeMin: 45,
  parq: {},
});

export function anneeValide(annee: number | undefined, now: Date = new Date()): annee is number {
  return annee !== undefined && Number.isInteger(annee) && annee >= ANNEE_MIN && annee <= now.getFullYear();
}

/** À n'appeler qu'avec une année valide. */
export function estMineur(annee: number, now: Date = new Date()): boolean {
  return ageBand(annee, now) === null;
}

export function parqAlerte(parq: Brouillon['parq']): boolean {
  return Object.values(parq).some((v) => v === true);
}

/** Suggestion simple, toujours modifiable. Les programmes détaillés arrivent au jalon 4. */
export function programmeRecommande(
  b: Pick<Brouillon, 'objectif' | 'level' | 'materiel' | 'seancesParSemaine'>,
): ProgrammeId {
  const n = b.seancesParSemaine;
  // Salle = matériel de salle (barre, machine, haltères). Élastique = domicile
  const salle = b.materiel.some((m) => m === 'barre' || m === 'machine' || m === 'halteres');

  if (b.objectif === 'seche' && n <= 4) return 'seche_3j';

  // Nouveaux programmes femmes - priorité pour les femmes (domicile)
  if (!salle) {
    if (b.objectif === 'prise_de_muscle') {
      if (b.level === 'debutant') return 'glutes_focus';
      if (b.level === 'intermediaire') return 'body_sculpt_femme';
      if (b.level === 'confirme') return 'post_partum';
    }
    return 'haut_du_corps_domicile';
  }

  if (n <= 2) return b.level === 'debutant' ? 'debutant_2j' : 'full_body_3j';
  if (n === 3) return 'full_body_3j';
  if (n === 4) return 'upper_lower_4j';
  return b.level === 'debutant' ? 'upper_lower_4j' : 'ppl_5_6j';
}

/** Valide le brouillon avec zod et produit un profil. Lève une erreur si incomplet ou invalide. */
export function construireProfil(b: Brouillon, theme: Profile['theme'], now: Date = new Date()): Profile {
  const schema = z.object({
    anneeNaissance: z.number().int().min(ANNEE_MIN).max(now.getFullYear()),
    level: z.enum(NIVEAUX),
    materiel: z.array(z.enum([...MATERIELS, 'lest'])).min(1),
    accessoires: z.array(z.enum(ACCESSOIRES)),
    seancesParSemaine: z.number().int().min(2).max(6),
    reglageAge: z.literal('auto'),
    theme: z.enum(['clair', 'sombre', 'auto']),
    objectif: z.enum(OBJECTIFS),
    dureeMin: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(75)]),
    parqAlerte: z.boolean(),
  });
  return schema.parse({
    anneeNaissance: b.anneeNaissance,
    level: b.level,
    materiel: b.materiel,
    accessoires: b.accessoires,
    seancesParSemaine: b.seancesParSemaine,
    reglageAge: 'auto',
    theme,
    objectif: b.objectif,
    dureeMin: b.dureeMin,
    parqAlerte: parqAlerte(b.parq),
  });
}
