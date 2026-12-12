export type Equipment = 'poids_du_corps' | 'halteres' | 'elastique' | 'barre' | 'machine' | 'lest';
export type Level = 'debutant' | 'intermediaire' | 'confirme';
export type AgeBand = '18-29' | '30-39' | '40-49' | '50-59' | '60+';
export type Objectif = 'prise_de_muscle' | 'seche' | 'force' | 'remise_en_forme';
export type Accessoire = 'barre_traction' | 'banc';
export type DureeMin = 30 | 45 | 60 | 75;
export type ZoneGene = 'epaules' | 'dos' | 'genoux' | 'hanches' | 'coudes' | 'poignets' | 'chevilles';
export type Ressenti = 'trop_facile' | 'bien' | 'trop_dur';
export type LoadMode =
  | 'reps_seules'
  | 'charge_par_main'
  | 'charge_totale'
  | 'lest_ajoute'
  | 'assistance'
  | 'duree';

export interface Exercise {
  id: string;
  nom: string;
  muscles: string[];
  equipment: Equipment;
  loadMode: LoadMode;
  unilateral: boolean;
  videoUrl?: string;
  gifUrl?: string;
  consignes: string[];
  erreurs: string[];
  variantes: {
    plusFacile?: string[];
    plusDifficile?: string[];
    confortArticulaire?: string[];
    sansImpact?: string[];
  };
  mouvement: string;
  impact: 'faible' | 'eleve';
  /** Accessoires indispensables (barre de traction, banc). */
  accessoires?: Accessoire[];
  /** Exercice créé par l'utilisateur. */
  personnalise?: boolean;
}
export interface SetLog {
  reps?: number;
  chargeKg?: number;
  dureeS?: number;
  rpe?: number;
  cote?: 'G' | 'D';
  done: boolean;
}
export interface SessionTemplateItem {
  exerciseId: string;
  series: number;
  repsMin: number;
  repsMax: number;
  reposS: number;
  bloc?: 'superset' | 'circuit' | 'finisher';
}
export interface Profile {
  anneeNaissance: number;
  level: Level;
  materiel: Equipment[];
  seancesParSemaine: number;
  reglageAge: 'auto' | 'plus_doux' | 'standard' | 'plus_intense';
  theme: 'clair' | 'sombre' | 'auto';
  objectif: Objectif;
  accessoires: Accessoire[];
  dureeMin: DureeMin;
  /** true si au moins une réponse « oui » au questionnaire santé (le détail des réponses n'est pas conservé). */
  parqAlerte: boolean;
  /** Sexe de l'utilisateur pour programmes spécifiques */
  sexe?: 'femme' | 'homme';
  /** Phase post-partum si applicable */
  postPartumPhase?: 'pre' | 'post' | undefined;
}
export interface WorkoutSession {
  id: string;
  date: string;
  templateId?: string;
  items: { exerciseId: string; sets: SetLog[]; note?: string }[];
  finished: boolean;
}

export interface SeanceProgramme {
  id: string;
  nom: string;
  items: SessionTemplateItem[];
}

/** Programme : séances types (A, B, C…) jouées en cycle de 4 semaines répétable. */
export interface Programme {
  id: string;
  nom: string;
  description: string;
  objectifs: Objectif[];
  niveaux: Level[];
  joursMin: number;
  joursMax: number;
  seances: SeanceProgramme[];
  personnalise?: boolean;
}

export type RepasType = 'petit_dejeuner' | 'dejeuner' | 'diner' | 'collation';

export interface Aliment {
  id: string;
  nom: string;
  caloriesPour100g: number;
  proteinesPour100g: number;
  glucidesPour100g: number;
  lipidesPour100g: number;
  /** true si créé par l'utilisateur */
  personnalise?: boolean;
}

export interface RepasItem {
  alimentId: string;
  quantiteG: number;
}

export interface Repas {
  id: string;
  date: string;
  type: RepasType;
  items: RepasItem[];
  note?: string;
}

export interface ObjectifsNutrition {
  calories: number;
  proteinesG: number;
  glucidesG: number;
  lipidesG: number;
}

export interface NutritionQuotidienne {
  date: string;
  repas: Repas[];
  totaux: {
    calories: number;
    proteinesG: number;
    glucidesG: number;
    lipidesG: number;
  };
  objectifs: ObjectifsNutrition;
}
