import type { Exercise, Profile, SessionTemplateItem } from './types';

/** Petit catalogue de test (le vrai catalogue arrive avec le seed du jalon 4). */
const ex = (
  e: Partial<Exercise> & Pick<Exercise, 'id' | 'equipment' | 'loadMode' | 'mouvement'>,
): Exercise => ({
  nom: e.id.replaceAll('_', ' '),
  muscles: [],
  unilateral: false,
  consignes: [],
  erreurs: [],
  variantes: {},
  impact: 'faible',
  ...e,
});

export const CATALOGUE: Record<string, Exercise> = Object.fromEntries(
  [
    ex({
      id: 'pompes',
      equipment: 'poids_du_corps',
      loadMode: 'reps_seules',
      mouvement: 'poussee_horizontale',
      muscles: ['pectoraux', 'triceps', 'epaules'],
      variantes: { plusFacile: ['pompes_genoux'], plusDifficile: ['pompes_pieds_sureleves'] },
    }),
    ex({
      id: 'pompes_pieds_sureleves',
      equipment: 'poids_du_corps',
      loadMode: 'reps_seules',
      mouvement: 'poussee_horizontale',
      muscles: ['pectoraux', 'triceps', 'epaules'],
      variantes: { plusDifficile: ['pompes_lestees'] },
    }),
    ex({
      id: 'pompes_lestees',
      equipment: 'lest',
      loadMode: 'lest_ajoute',
      mouvement: 'poussee_horizontale',
      muscles: ['pectoraux', 'triceps', 'epaules'],
    }),
    ex({
      id: 'developpe_halteres',
      equipment: 'halteres',
      loadMode: 'charge_par_main',
      mouvement: 'poussee_horizontale',
      muscles: ['pectoraux', 'triceps', 'epaules'],
      variantes: { confortArticulaire: ['developpe_neutre'] },
    }),
    ex({
      id: 'developpe_neutre',
      equipment: 'halteres',
      loadMode: 'charge_par_main',
      mouvement: 'poussee_horizontale',
      muscles: ['pectoraux', 'triceps', 'epaules'],
    }),
    ex({
      id: 'goblet_squat',
      equipment: 'halteres',
      loadMode: 'charge_totale',
      mouvement: 'squat',
      muscles: ['quadriceps', 'fessiers'],
    }),
    ex({
      id: 'squat_saute',
      equipment: 'poids_du_corps',
      loadMode: 'reps_seules',
      mouvement: 'squat',
      muscles: ['quadriceps', 'fessiers', 'mollets'],
      impact: 'eleve',
      variantes: { sansImpact: ['squat_chaise', 'goblet_squat'] },
    }),
    ex({
      id: 'squat_chaise',
      equipment: 'poids_du_corps',
      loadMode: 'reps_seules',
      mouvement: 'squat',
      muscles: ['quadriceps', 'fessiers'],
    }),
    ex({
      id: 'fentes_sautees',
      equipment: 'poids_du_corps',
      loadMode: 'reps_seules',
      mouvement: 'fente',
      muscles: ['quadriceps', 'fessiers'],
      impact: 'eleve',
      variantes: { sansImpact: ['fentes_arriere'] },
    }),
    ex({
      id: 'fentes_arriere',
      equipment: 'poids_du_corps',
      loadMode: 'reps_seules',
      mouvement: 'fente',
      muscles: ['quadriceps', 'fessiers'],
    }),
    ex({
      id: 'rowing_unilateral',
      equipment: 'halteres',
      loadMode: 'charge_par_main',
      unilateral: true,
      mouvement: 'tirage_horizontal',
      muscles: ['dos', 'biceps'],
    }),
    ex({
      id: 'souleve_de_terre',
      equipment: 'barre',
      loadMode: 'charge_totale',
      mouvement: 'charniere',
      muscles: ['ischios', 'dos', 'fessiers'],
    }),
    ex({
      id: 'traction_assistee',
      equipment: 'machine',
      loadMode: 'assistance',
      mouvement: 'tirage_vertical',
      muscles: ['dos', 'biceps'],
      variantes: { plusDifficile: ['traction'] },
    }),
    ex({
      id: 'traction',
      equipment: 'poids_du_corps',
      loadMode: 'reps_seules',
      mouvement: 'tirage_vertical',
      muscles: ['dos', 'biceps'],
    }),
    ex({
      id: 'planche',
      equipment: 'poids_du_corps',
      loadMode: 'duree',
      mouvement: 'gainage',
      muscles: ['abdos'],
    }),
    ex({
      id: 'equilibre_unipodal',
      equipment: 'poids_du_corps',
      loadMode: 'duree',
      mouvement: 'equilibre',
      muscles: ['mollets', 'fessiers'],
    }),
    ex({
      id: 'curl_halteres',
      equipment: 'halteres',
      loadMode: 'charge_par_main',
      mouvement: 'flexion_coude',
      muscles: ['biceps'],
    }),
    ex({
      id: 'face_pull_elastique',
      equipment: 'elastique',
      loadMode: 'reps_seules',
      mouvement: 'tirage_horizontal',
      muscles: ['epaules', 'dos'],
    }),
  ].map((e) => [e.id, e]),
);

const item = (
  exerciseId: string,
  series: number,
  repsMin: number,
  repsMax: number,
  reposS: number,
): SessionTemplateItem => ({
  exerciseId,
  series,
  repsMin,
  repsMax,
  reposS,
});

/** Séance mixte : poids du corps + haltères + gainage (18 séries). */
export const SEANCE_MIXTE: SessionTemplateItem[] = [
  item('pompes', 3, 8, 12, 60),
  item('goblet_squat', 3, 6, 8, 90),
  item('rowing_unilateral', 3, 10, 12, 60),
  item('squat_saute', 3, 10, 15, 45),
  item('developpe_halteres', 3, 8, 12, 75),
  item('planche', 3, 30, 45, 45),
];

/** Longue séance (8 exercices) pour tester la durée maximale. */
export const SEANCE_LONGUE: SessionTemplateItem[] = [
  item('goblet_squat', 4, 6, 8, 90),
  item('developpe_halteres', 4, 8, 12, 90),
  item('rowing_unilateral', 4, 8, 12, 90),
  item('souleve_de_terre', 4, 5, 8, 120),
  item('curl_halteres', 3, 10, 12, 60),
  item('face_pull_elastique', 3, 12, 15, 60),
  item('pompes', 3, 10, 15, 60),
  item('fentes_arriere', 3, 10, 12, 60),
];

export const profilDe = (anneeNaissance: number, patch: Partial<Profile> = {}): Profile => ({
  anneeNaissance,
  level: 'intermediaire',
  materiel: ['poids_du_corps', 'halteres', 'elastique', 'barre', 'machine'],
  seancesParSemaine: 3,
  reglageAge: 'auto',
  theme: 'auto',
  objectif: 'prise_de_muscle',
  accessoires: [],
  dureeMin: 60,
  parqAlerte: false,
  ...patch,
});

/** Date de référence des tests : en 2026, 1996 = 30 ans, 1976 = 50 ans, 1961 = 65 ans. */
export const MAINTENANT = new Date('2026-11-11T10:00:00Z');
export const NAISSANCE = { 25: 2001, 30: 1996, 40: 1986, 50: 1976, 65: 1961 } as const;
