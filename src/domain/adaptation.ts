import { ageBand } from './age';
import { CONFIG, type ConfigAdaptation } from './config';
import { doitAssouplir, zonesAlerte } from './ressenti';
import type { AgeBand, Equipment, Exercise, Profile, Ressenti, SessionTemplateItem, ZoneGene } from './types';

export const BANDES: readonly AgeBand[] = ['18-29', '30-39', '40-49', '50-59', '60+'];
export type Catalogue = Readonly<Record<string, Exercise>>;

/** Explications structurées (sans texte) : l'interface les traduit via `i18n/explications.ts`. */
export type Explication =
  | { code: 'reglage_manuel'; reglage: Profile['reglageAge'] }
  | { code: 'assouplissement_ressenti' }
  | { code: 'series_plafonnees' }
  | { code: 'echauffement_allonge'; minutes: number }
  | { code: 'mobilite'; zones: ZoneGene[] }
  | { code: 'repos_plus'; secondes: number }
  | { code: 'volume_reduit'; pourcent: number }
  | { code: 'variante_confort'; exerciseId: string }
  | { code: 'variante_sans_impact'; exerciseId: string }
  | { code: 'variante_zone_gene'; zone: ZoneGene; exerciseId: string }
  | { code: 'sans_alternative'; exerciseId: string }
  | { code: 'equilibre_ajoute'; exerciseId: string }
  | { code: 'seance_raccourcie'; exercices: number }
  | { code: 'recuperation'; heures: number }
  | { code: 'conseil_professionnel'; zone: ZoneGene };

export interface ItemAdapte extends SessionTemplateItem {
  /** Exercice d'origine quand il a été remplacé par une variante. */
  exerciseOrigineId?: string;
}

export interface ContexteAdaptation {
  /** Ressentis des dernières séances, du plus ancien au plus récent. */
  ressentis?: Ressenti[];
  /** Zones de gêne signalées (une entrée par signalement). */
  genes?: ZoneGene[];
  now?: Date;
}

export interface SeanceAdaptee {
  bande: AgeBand;
  items: ItemAdapte[];
  echauffementMin: number;
  mobilite: boolean;
  zonesMobilite: ZoneGene[];
  /** Fréquence conseillée des semaines de décharge, pour le planificateur. */
  deloadSemaines: readonly [number, number] | null;
  /** Délai minimal entre deux séances sollicitant les mêmes groupes, pour le planificateur. */
  recuperationH: number | null;
  dureeEstimeeMin: number;
  zonesAlerte: ZoneGene[];
  explications: Explication[];
}

export class AgeNonAutoriseError extends Error {
  constructor() {
    super('age_non_autorise');
  }
}

/**
 * Tranche d'âge effective. Le réglage manuel prime sur l'automatique :
 * « standard » ignore l'âge ; « plus doux » / « plus intense » décalent d'une tranche vers l'avant / l'arrière.
 * L'assouplissement lié au ressenti ne s'applique qu'en mode automatique.
 */
export function bandeEffective(
  profil: Pick<Profile, 'anneeNaissance' | 'reglageAge'>,
  opts: { assouplir?: boolean; now?: Date } = {},
): AgeBand {
  const reelle = ageBand(profil.anneeNaissance, opts.now);
  if (reelle === null) throw new AgeNonAutoriseError();
  const i = BANDES.indexOf(reelle);
  const decalage =
    profil.reglageAge === 'standard'
      ? -i
      : profil.reglageAge === 'plus_doux'
        ? 1
        : profil.reglageAge === 'plus_intense'
          ? -1
          : opts.assouplir
            ? 1
            : 0;
  return BANDES[Math.min(BANDES.length - 1, Math.max(0, i + decalage))] ?? reelle;
}

/** Exercice « lourd » : charge externe (hors poids du corps / élastique) et au plus 8 répétitions. */
export function estLourd(exercise: Exercise, item: SessionTemplateItem): boolean {
  return exercise.equipment !== 'poids_du_corps' && exercise.equipment !== 'elastique' && item.repsMax <= 8;
}

const disponible = (ex: Exercise, materiel: Equipment[]) =>
  ex.equipment === 'poids_du_corps' || materiel.includes(ex.equipment);

/** Estimation simple : échauffement + séries × (temps de travail + repos). */
export function estimerDureeMin(
  items: SessionTemplateItem[],
  catalogue: Catalogue,
  echauffementMin: number,
  config: ConfigAdaptation = CONFIG,
): number {
  let s = 0;
  for (const it of items) {
    const ex = catalogue[it.exerciseId];
    const travail = ex?.loadMode === 'duree' ? it.repsMax : config.secondesParSerie;
    s += it.series * (travail + it.reposS);
  }
  return echauffementMin + s / 60;
}

/** Retire des séries (en commençant par les derniers exercices les plus chargés) jusqu'au volume cible. */
export function reduireSeries<T extends SessionTemplateItem>(items: T[], facteur: number): T[] {
  const total = items.reduce((n, i) => n + i.series, 0);
  const cible = Math.max(items.length, Math.round(total * facteur));
  const plancher = items.map((i) => Math.min(2, i.series));
  const res = items.map((i) => ({ ...i }));
  let courant = total;
  while (courant > cible) {
    let choix = -1;
    res.forEach((it, idx) => {
      if (it.series > (plancher[idx] ?? 1) && (choix === -1 || it.series >= (res[choix]?.series ?? 0)))
        choix = idx;
    });
    if (choix === -1) break;
    (res[choix] as T).series -= 1;
    courant -= 1;
  }
  return res;
}

/** Vrai si le délai de récupération est respecté pour des groupes musculaires communs. */
export function recuperationSuffisante(a: {
  dernierMuscles: string[];
  dernierDate: Date;
  prochainMuscles: string[];
  now: Date;
  minH: number | null;
}): boolean {
  if (a.minH === null) return true;
  if (!a.prochainMuscles.some((m) => a.dernierMuscles.includes(m))) return true;
  return (a.now.getTime() - a.dernierDate.getTime()) / 3_600_000 >= a.minH;
}

/**
 * Adapte un modèle de séance au profil (âge, niveau, réglage manuel) et au contexte (ressenti, gênes).
 * Fonction pure : le modèle d'entrée n'est jamais modifié.
 */
export function adapterSeance(
  profil: Profile,
  modele: SessionTemplateItem[],
  catalogue: Catalogue,
  contexte: ContexteAdaptation = {},
  config: ConfigAdaptation = CONFIG,
): SeanceAdaptee {
  const assouplir = profil.reglageAge === 'auto' && doitAssouplir(contexte.ressentis ?? [], config);
  const bande = bandeEffective(profil, { assouplir, now: contexte.now });
  const p = config.bandes[bande];
  const alertes = zonesAlerte(contexte.genes ?? [], config);
  const musclesGene = (z: ZoneGene) => config.zonesGene[z];

  const exPreambule: Explication[] = [];
  if (profil.reglageAge !== 'auto') exPreambule.push({ code: 'reglage_manuel', reglage: profil.reglageAge });
  if (assouplir) exPreambule.push({ code: 'assouplissement_ressenti' });

  // 1. Niveau : plafond de séries par exercice
  const { seriesMax } = config.niveaux[profil.level];
  let items: ItemAdapte[] = modele.map((i) => ({ ...i, series: Math.min(i.series, seriesMax) }));
  if (items.some((i, k) => i.series !== modele[k]?.series)) exPreambule.push({ code: 'series_plafonnees' });

  // 2. Variantes : sans impact, confort articulaire, zones de gêne
  const presents = new Set(items.map((i) => i.exerciseId));
  const exVariantes: Explication[] = [];
  const exSansAlt: Explication[] = [];
  const trouver = (ids: string[] | undefined) =>
    (ids ?? [])
      .map((id) => catalogue[id])
      .find((v): v is Exercise => v !== undefined && disponible(v, profil.materiel) && !presents.has(v.id));
  items = items.map((item) => {
    const ex = catalogue[item.exerciseId];
    if (!ex) return item;
    const zone = alertes.find((z) => ex.muscles.some((m) => musclesGene(z).includes(m)));
    let alt: Exercise | undefined;
    let explication: Explication | undefined;
    if (p.remplacerImpactEleve && ex.impact === 'eleve') {
      alt = trouver(ex.variantes.sansImpact);
      if (alt) explication = { code: 'variante_sans_impact', exerciseId: alt.id };
      else exSansAlt.push({ code: 'sans_alternative', exerciseId: ex.id });
    }
    if (!alt && zone) {
      alt = trouver(ex.variantes.confortArticulaire) ?? trouver(ex.variantes.sansImpact);
      if (alt) explication = { code: 'variante_zone_gene', zone, exerciseId: alt.id };
    }
    if (!alt && p.confortArticulaire) {
      alt = trouver(ex.variantes.confortArticulaire);
      if (alt) explication = { code: 'variante_confort', exerciseId: alt.id };
    }
    if (!alt || !explication) return item;
    presents.add(alt.id);
    exVariantes.push(explication);
    return { ...item, exerciseId: alt.id, exerciseOrigineId: item.exerciseId };
  });

  // 3. Repos supplémentaire
  let reposPlus = 0;
  items = items.map((item) => {
    const ex = catalogue[item.exerciseId];
    const plus = ex && estLourd(ex, item) ? p.reposSupplementaireS.lourd : p.reposSupplementaireS.autre;
    reposPlus = Math.max(reposPlus, plus);
    return plus > 0 ? { ...item, reposS: item.reposS + plus } : item;
  });

  // 4. Volume
  const avant = items.reduce((n, i) => n + i.series, 0);
  items = reduireSeries(items, p.volumeFacteur);
  const apres = items.reduce((n, i) => n + i.series, 0);

  // 5. Un exercice d'équilibre / gainage par séance
  const exEquilibre: Explication[] = [];
  const estEquilibre = (id: string) => config.equilibre.mouvements.includes(catalogue[id]?.mouvement ?? '');
  if (p.exerciceEquilibre && !items.some((i) => estEquilibre(i.exerciseId))) {
    const cand = config.equilibre.mouvements
      .flatMap((m) => Object.values(catalogue).filter((e) => e.mouvement === m))
      .find((e) => disponible(e, profil.materiel) && !presents.has(e.id));
    if (cand) {
      const [mn, mx] = cand.loadMode === 'duree' ? config.equilibre.dureeS : config.equilibre.reps;
      items.push({
        exerciseId: cand.id,
        series: config.equilibre.series,
        repsMin: mn,
        repsMax: mx,
        reposS: config.equilibre.reposS,
      });
      exEquilibre.push({ code: 'equilibre_ajoute', exerciseId: cand.id });
    }
  }

  // 6. Durée maximale : on retire d'abord les exercices accessoires (dernier d'abord), puis, si besoin, les autres
  //    exercices sauf l'équilibre, sans descendre sous `minExercices`.
  const exRaccourcie: Explication[] = [];
  if (p.dureeMaxMin !== null) {
    const fondamental = (id: string) =>
      config.mouvementsFondamentaux.includes(catalogue[id]?.mouvement ?? '');
    let retires = 0;
    while (
      items.length > config.minExercices &&
      estimerDureeMin(items, catalogue, p.echauffementMin, config) > p.dureeMaxMin
    ) {
      let idx = items.map((i) => fondamental(i.exerciseId) || estEquilibre(i.exerciseId)).lastIndexOf(false);
      if (idx === -1) idx = items.map((i) => estEquilibre(i.exerciseId)).lastIndexOf(false);
      if (idx === -1) break;
      items.splice(idx, 1);
      retires += 1;
    }
    if (retires > 0) exRaccourcie.push({ code: 'seance_raccourcie', exercices: retires });
  }

  const explications: Explication[] = [
    ...exPreambule,
    ...(p.echauffementMin > config.baseEchauffementMin
      ? [{ code: 'echauffement_allonge', minutes: p.echauffementMin } as const]
      : []),
    ...(p.mobilite ? [{ code: 'mobilite', zones: p.zonesMobilite } as const] : []),
    ...(reposPlus > 0 ? [{ code: 'repos_plus', secondes: reposPlus } as const] : []),
    ...(apres < avant
      ? [{ code: 'volume_reduit', pourcent: Math.round((1 - apres / avant) * 100) } as const]
      : []),
    ...exVariantes,
    ...exSansAlt,
    ...exEquilibre,
    ...exRaccourcie,
    ...(p.recuperationH !== null ? [{ code: 'recuperation', heures: p.recuperationH } as const] : []),
    ...alertes.map((zone) => ({ code: 'conseil_professionnel', zone }) as const),
  ];

  return {
    bande,
    items,
    echauffementMin: p.echauffementMin,
    mobilite: p.mobilite,
    zonesMobilite: p.zonesMobilite,
    deloadSemaines: p.deloadSemaines,
    recuperationH: p.recuperationH,
    dureeEstimeeMin: Math.round(estimerDureeMin(items, catalogue, p.echauffementMin, config)),
    zonesAlerte: alertes,
    explications,
  };
}
