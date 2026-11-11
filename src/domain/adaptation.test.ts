import {
  AgeNonAutoriseError,
  adapterSeance,
  bandeEffective,
  estLourd,
  estimerDureeMin,
  recuperationSuffisante,
  reduireSeries,
  type Explication,
} from './adaptation';
import { CATALOGUE, MAINTENANT, NAISSANCE, SEANCE_LONGUE, SEANCE_MIXTE, profilDe } from './fixtures';
import type { SessionTemplateItem } from './types';

const ctx = { now: MAINTENANT };
const codes = (e: Explication[]) => e.map((x) => x.code);
const total = (items: SessionTemplateItem[]) => items.reduce((n, i) => n + i.series, 0);
const ligne = (
  exerciseId: string,
  series = 3,
  repsMin = 8,
  repsMax = 12,
  reposS = 60,
): SessionTemplateItem => ({
  exerciseId,
  series,
  repsMin,
  repsMax,
  reposS,
});

describe('bandeEffective', () => {
  it.each([
    [NAISSANCE[25], '18-29'],
    [NAISSANCE[30], '30-39'],
    [NAISSANCE[40], '40-49'],
    [NAISSANCE[50], '50-59'],
    [NAISSANCE[65], '60+'],
  ])('automatique : né en %s -> %s', (annee, attendu) => {
    expect(bandeEffective(profilDe(annee), { now: MAINTENANT })).toBe(attendu);
  });
  it('refuse un mineur', () => {
    expect(() => bandeEffective(profilDe(2015), { now: MAINTENANT })).toThrow(AgeNonAutoriseError);
  });
  it.each([
    ['standard', NAISSANCE[65], '18-29'],
    ['standard', NAISSANCE[40], '18-29'],
    ['plus_doux', NAISSANCE[25], '30-39'],
    ['plus_doux', NAISSANCE[50], '60+'],
    ['plus_doux', NAISSANCE[65], '60+'],
    ['plus_intense', NAISSANCE[65], '50-59'],
    ['plus_intense', NAISSANCE[25], '18-29'],
    ['plus_intense', NAISSANCE[40], '30-39'],
  ] as const)('réglage %s, né en %s -> %s', (reglageAge, annee, attendu) => {
    expect(bandeEffective(profilDe(annee, { reglageAge }), { now: MAINTENANT })).toBe(attendu);
  });
  it('assouplissement : une tranche de plus en automatique, ignoré en manuel', () => {
    expect(bandeEffective(profilDe(NAISSANCE[30]), { assouplir: true, now: MAINTENANT })).toBe('40-49');
    expect(bandeEffective(profilDe(NAISSANCE[65]), { assouplir: true, now: MAINTENANT })).toBe('60+');
    expect(
      bandeEffective(profilDe(NAISSANCE[30], { reglageAge: 'standard' }), {
        assouplir: true,
        now: MAINTENANT,
      }),
    ).toBe('18-29');
  });
});

describe('même séance mixte adaptée à 30, 50 et 65 ans', () => {
  const a30 = adapterSeance(profilDe(NAISSANCE[30]), SEANCE_MIXTE, CATALOGUE, ctx);
  const a50 = adapterSeance(profilDe(NAISSANCE[50]), SEANCE_MIXTE, CATALOGUE, ctx);
  const a65 = adapterSeance(profilDe(NAISSANCE[65]), SEANCE_MIXTE, CATALOGUE, ctx);
  const repos = (a: typeof a30, id: string) => a.items.find((i) => i.exerciseId === id)?.reposS;

  it('30 ans : séance standard, aucune explication', () => {
    expect(a30.bande).toBe('30-39');
    expect(a30.items).toEqual(SEANCE_MIXTE);
    expect(a30.explications).toEqual([]);
    expect(a30).toMatchObject({
      echauffementMin: 5,
      mobilite: false,
      deloadSemaines: [6, 8],
      recuperationH: null,
      dureeEstimeeMin: 36,
    });
  });

  it('50 ans : échauffement et repos allongés, volume réduit, variantes sans impact et confort', () => {
    expect(a50.bande).toBe('50-59');
    expect(a50).toMatchObject({
      echauffementMin: 10,
      mobilite: true,
      zonesMobilite: ['epaules', 'hanches', 'chevilles'],
      deloadSemaines: [4, 5],
      recuperationH: 48,
    });
    expect(a50.items.map((i) => i.series)).toEqual([3, 3, 3, 3, 2, 2]);
    expect(a50.items[3]).toMatchObject({ exerciseId: 'squat_chaise', exerciseOrigineId: 'squat_saute' });
    expect(a50.items[4]).toMatchObject({
      exerciseId: 'developpe_neutre',
      exerciseOrigineId: 'developpe_halteres',
    });
    expect(repos(a50, 'pompes')).toBe(90);
    expect(repos(a50, 'goblet_squat')).toBe(120);
    expect(codes(a50.explications)).toEqual([
      'echauffement_allonge',
      'mobilite',
      'repos_plus',
      'volume_reduit',
      'variante_sans_impact',
      'variante_confort',
      'recuperation',
    ]);
    expect(a50.explications).toContainEqual({ code: 'repos_plus', secondes: 30 });
    expect(a50.explications).toContainEqual({ code: 'volume_reduit', pourcent: 11 });
    expect(a50.explications).toContainEqual({ code: 'variante_sans_impact', exerciseId: 'squat_chaise' });
  });

  it('65 ans : échauffement 12 min, repos +30/+45 s, volume −22 %, séance de 45 min maximum', () => {
    expect(a65.bande).toBe('60+');
    expect(a65.echauffementMin).toBe(12);
    expect(a65.items.map((i) => i.series)).toEqual([3, 3, 2, 2, 2, 2]);
    expect(repos(a65, 'goblet_squat')).toBe(135); // lourd : +45 s
    expect(repos(a65, 'pompes')).toBe(90); // autres : +30 s
    expect(a65.explications).toContainEqual({ code: 'repos_plus', secondes: 45 });
    expect(a65.explications).toContainEqual({ code: 'volume_reduit', pourcent: 22 });
    expect(a65.dureeEstimeeMin).toBe(44);
    expect(a65.dureeEstimeeMin).toBeLessThanOrEqual(45);
    expect(a65.items.some((i) => CATALOGUE[i.exerciseId]?.impact === 'eleve')).toBe(false);
  });

  it('plus l’âge avance, plus la séance est protectrice', () => {
    expect([a30, a50, a65].map((a) => total(a.items))).toEqual([18, 16, 14]);
    expect([a30, a50, a65].map((a) => a.echauffementMin)).toEqual([5, 10, 12]);
    expect(repos(a30, 'pompes')! < repos(a50, 'pompes')!).toBe(true);
    expect(a30.explications.length).toBeLessThan(a50.explications.length);
  });

  it('ne modifie jamais le modèle d’entrée', () => {
    const avant = JSON.stringify(SEANCE_MIXTE);
    adapterSeance(profilDe(NAISSANCE[65]), SEANCE_MIXTE, CATALOGUE, ctx);
    expect(JSON.stringify(SEANCE_MIXTE)).toBe(avant);
  });
});

describe('40-49 ans', () => {
  const a = adapterSeance(profilDe(NAISSANCE[40]), SEANCE_MIXTE, CATALOGUE, ctx);
  it('repos +15 s sur les exercices lourds uniquement, variantes confort, impact conservé', () => {
    expect(a.items.find((i) => i.exerciseId === 'goblet_squat')?.reposS).toBe(105);
    expect(a.items.find((i) => i.exerciseId === 'pompes')?.reposS).toBe(60);
    expect(a.items[4]).toMatchObject({ exerciseId: 'developpe_neutre' });
    expect(a.items[3]?.exerciseId).toBe('squat_saute');
    expect(total(a.items)).toBe(18);
    expect(codes(a.explications)).toEqual([
      'echauffement_allonge',
      'mobilite',
      'repos_plus',
      'variante_confort',
      'recuperation',
    ]);
    expect(a).toMatchObject({ echauffementMin: 8, deloadSemaines: [5, 6], recuperationH: 48 });
  });
});

describe('le réglage manuel prime', () => {
  it('« standard » à 65 ans donne la même séance qu’à 25 ans', () => {
    const jeune = adapterSeance(profilDe(NAISSANCE[25]), SEANCE_MIXTE, CATALOGUE, ctx);
    const senior = adapterSeance(
      profilDe(NAISSANCE[65], { reglageAge: 'standard' }),
      SEANCE_MIXTE,
      CATALOGUE,
      ctx,
    );
    expect(senior.items).toEqual(jeune.items);
    expect(senior.echauffementMin).toBe(jeune.echauffementMin);
    expect(codes(senior.explications)).toEqual(['reglage_manuel']);
  });
  it('« plus doux » à 25 ans : tranche 30-39 ; « plus intense » à 65 ans : tranche 50-59', () => {
    expect(
      adapterSeance(profilDe(NAISSANCE[25], { reglageAge: 'plus_doux' }), SEANCE_MIXTE, CATALOGUE, ctx).bande,
    ).toBe('30-39');
    const p = adapterSeance(
      profilDe(NAISSANCE[65], { reglageAge: 'plus_intense' }),
      SEANCE_MIXTE,
      CATALOGUE,
      ctx,
    );
    expect(p.bande).toBe('50-59');
    expect(p.explications[0]).toEqual({ code: 'reglage_manuel', reglage: 'plus_intense' });
  });
  it('un réglage manuel ignore la boucle de ressenti', () => {
    const a = adapterSeance(profilDe(NAISSANCE[30], { reglageAge: 'standard' }), SEANCE_MIXTE, CATALOGUE, {
      ...ctx,
      ressentis: ['trop_dur', 'trop_dur'],
    });
    expect(a.bande).toBe('18-29');
    expect(codes(a.explications)).not.toContain('assouplissement_ressenti');
  });
});

describe('boucle de ressenti', () => {
  it('après des séances « Trop dur » répétées, assouplit d’une tranche (automatique)', () => {
    const a = adapterSeance(profilDe(NAISSANCE[30]), SEANCE_MIXTE, CATALOGUE, {
      ...ctx,
      ressentis: ['bien', 'trop_dur', 'trop_dur'],
    });
    expect(a.bande).toBe('40-49');
    expect(a.echauffementMin).toBe(8);
    expect(a.explications[0]).toEqual({ code: 'assouplissement_ressenti' });
  });
  it('un seul « Trop dur » ne change rien', () => {
    expect(
      adapterSeance(profilDe(NAISSANCE[30]), SEANCE_MIXTE, CATALOGUE, {
        ...ctx,
        ressentis: ['trop_dur', 'bien', 'bien'],
      }).bande,
    ).toBe('30-39');
  });
});

describe('gênes répétées', () => {
  const genes = ['epaules', 'epaules', 'epaules'] as const;
  it('3 gênes sur la même zone : alternative proposée et conseil de consulter', () => {
    const a = adapterSeance(profilDe(NAISSANCE[30]), SEANCE_MIXTE, CATALOGUE, { ...ctx, genes: [...genes] });
    expect(a.zonesAlerte).toEqual(['epaules']);
    expect(a.items.find((i) => i.exerciseOrigineId === 'developpe_halteres')?.exerciseId).toBe(
      'developpe_neutre',
    );
    expect(a.explications).toContainEqual({
      code: 'variante_zone_gene',
      zone: 'epaules',
      exerciseId: 'developpe_neutre',
    });
    expect(a.explications.at(-1)).toEqual({ code: 'conseil_professionnel', zone: 'epaules' });
    expect(a.items.find((i) => i.exerciseId === 'goblet_squat')?.exerciseOrigineId).toBeUndefined();
  });
  it('2 gênes seulement : aucune alerte', () => {
    const a = adapterSeance(profilDe(NAISSANCE[30]), SEANCE_MIXTE, CATALOGUE, {
      ...ctx,
      genes: ['epaules', 'epaules'],
    });
    expect(a.zonesAlerte).toEqual([]);
    expect(a.items).toEqual(SEANCE_MIXTE);
  });
  it('la gêne s’applique aussi à un utilisateur en réglage « standard »', () => {
    const a = adapterSeance(profilDe(NAISSANCE[65], { reglageAge: 'standard' }), SEANCE_MIXTE, CATALOGUE, {
      ...ctx,
      genes: [...genes],
    });
    expect(a.zonesAlerte).toEqual(['epaules']);
  });
});

describe('impact élevé', () => {
  it('sans alternative disponible, l’exercice est conservé et l’adaptation le signale', () => {
    const cat = { ...CATALOGUE };
    delete cat.squat_chaise;
    const a = adapterSeance(
      profilDe(NAISSANCE[50], { materiel: ['poids_du_corps'] }),
      [ligne('pompes'), ligne('squat_saute')],
      cat,
      ctx,
    );
    expect(a.items.slice(0, 2).map((i) => i.exerciseId)).toEqual(['pompes', 'squat_saute']); // l'équilibre est ajouté après
    expect(a.explications).toContainEqual({ code: 'sans_alternative', exerciseId: 'squat_saute' });
  });
  it('ne choisit pas une variante déjà présente dans la séance', () => {
    const a = adapterSeance(
      profilDe(NAISSANCE[50]),
      [ligne('squat_saute'), ligne('squat_chaise')],
      CATALOGUE,
      ctx,
    );
    expect(a.items[0]?.exerciseId).toBe('goblet_squat');
  });
  it('ne choisit pas une variante qui demande un matériel absent', () => {
    const a = adapterSeance(
      profilDe(NAISSANCE[50], { materiel: ['poids_du_corps'] }),
      [ligne('squat_saute')],
      CATALOGUE,
      ctx,
    );
    expect(a.items[0]?.exerciseId).toBe('squat_chaise');
  });
  it.each(['fentes_sautees'])('%s est remplacé dès 50 ans', (id) => {
    expect(adapterSeance(profilDe(NAISSANCE[50]), [ligne(id)], CATALOGUE, ctx).items[0]?.exerciseId).toBe(
      'fentes_arriere',
    );
  });
});

describe('exercice d’équilibre ou de gainage', () => {
  const sansGainage = [ligne('pompes'), ligne('goblet_squat', 3, 6, 8), ligne('rowing_unilateral')];
  it('ajouté à partir de 50 ans quand la séance n’en contient pas', () => {
    const a = adapterSeance(profilDe(NAISSANCE[50]), sansGainage, CATALOGUE, ctx);
    expect(a.items.at(-1)).toEqual({
      exerciseId: 'equilibre_unipodal',
      series: 2,
      repsMin: 20,
      repsMax: 30,
      reposS: 45,
    });
    expect(a.explications).toContainEqual({ code: 'equilibre_ajoute', exerciseId: 'equilibre_unipodal' });
  });
  it('pas ajouté à 30 ans', () => {
    expect(adapterSeance(profilDe(NAISSANCE[30]), sansGainage, CATALOGUE, ctx).items).toHaveLength(3);
  });
  it('pas ajouté quand la séance contient déjà du gainage', () => {
    const a = adapterSeance(profilDe(NAISSANCE[50]), SEANCE_MIXTE, CATALOGUE, ctx);
    expect(codes(a.explications)).not.toContain('equilibre_ajoute');
  });
  it('pas ajouté si le catalogue n’en propose pas', () => {
    const cat = { ...CATALOGUE };
    delete cat.equilibre_unipodal;
    delete cat.planche;
    expect(adapterSeance(profilDe(NAISSANCE[50]), sansGainage, cat, ctx).items).toHaveLength(3);
  });
});

describe('séance de 45 minutes maximum à 60 ans et plus', () => {
  const a = adapterSeance(profilDe(NAISSANCE[65]), SEANCE_LONGUE, CATALOGUE, ctx);
  it('raccourcit la séance en retirant d’abord les accessoires', () => {
    expect(a.dureeEstimeeMin).toBeLessThanOrEqual(45);
    expect(a.items.some((i) => i.exerciseId === 'curl_halteres')).toBe(false);
    expect(a.explications.find((e) => e.code === 'seance_raccourcie')).toMatchObject({
      exercices: expect.any(Number),
    });
  });
  it('conserve l’exercice d’équilibre et au moins 3 exercices', () => {
    expect(a.items.some((i) => i.exerciseId === 'equilibre_unipodal')).toBe(true);
    expect(a.items.length).toBeGreaterThanOrEqual(3);
  });
  it('ne raccourcit pas à 30 ans', () => {
    expect(adapterSeance(profilDe(NAISSANCE[30]), SEANCE_LONGUE, CATALOGUE, ctx).items).toHaveLength(8);
  });
});

describe('niveau', () => {
  it('plafonne le nombre de séries d’un débutant', () => {
    const a = adapterSeance(
      profilDe(NAISSANCE[30], { level: 'debutant' }),
      [ligne('pompes', 5)],
      CATALOGUE,
      ctx,
    );
    expect(a.items[0]?.series).toBe(3);
    expect(a.explications[0]).toEqual({ code: 'series_plafonnees' });
  });
  it('pas de plafonnement inutile', () => {
    const a = adapterSeance(
      profilDe(NAISSANCE[30], { level: 'confirme' }),
      [ligne('pompes', 5)],
      CATALOGUE,
      ctx,
    );
    expect(a.items[0]?.series).toBe(5);
    expect(a.explications).toEqual([]);
  });
});

describe('robustesse', () => {
  it('conserve tel quel un exercice absent du catalogue', () => {
    const a = adapterSeance(profilDe(NAISSANCE[65]), [ligne('inconnu')], CATALOGUE, ctx);
    expect(a.items[0]).toMatchObject({ exerciseId: 'inconnu' });
  });
  it('modèle vide', () => {
    const a = adapterSeance(profilDe(NAISSANCE[30]), [], CATALOGUE, ctx);
    expect(a.items).toEqual([]);
    expect(a.dureeEstimeeMin).toBe(5);
  });
  it('refuse un mineur', () => {
    expect(() => adapterSeance(profilDe(2015), SEANCE_MIXTE, CATALOGUE, ctx)).toThrow(AgeNonAutoriseError);
  });
});

describe('estLourd', () => {
  it.each([
    ['goblet_squat', 8, true],
    ['goblet_squat', 12, false],
    ['souleve_de_terre', 5, true],
    ['pompes', 5, false],
    ['face_pull_elastique', 5, false],
  ])('%s à %s reps max -> %s', (id, repsMax, attendu) => {
    expect(estLourd(CATALOGUE[id]!, ligne(id, 3, 5, repsMax))).toBe(attendu);
  });
});

describe('reduireSeries', () => {
  it('facteur 1 : inchangé', () => expect(total(reduireSeries([ligne('a'), ligne('b')], 1))).toBe(6));
  it('retire en priorité sur les derniers exercices, par un à la fois', () => {
    expect(reduireSeries([ligne('a'), ligne('b'), ligne('c')], 0.8).map((i) => i.series)).toEqual([3, 2, 2]);
  });
  it('garde au moins 2 séries quand il y en avait 2 ou plus, et 1 quand il n’y en avait qu’une', () => {
    expect(reduireSeries([ligne('a', 3), ligne('b', 3)], 0.1).map((i) => i.series)).toEqual([2, 2]);
    expect(reduireSeries([ligne('a', 1), ligne('b', 3)], 0.1).map((i) => i.series)).toEqual([1, 2]);
  });
  it('ne modifie pas l’entrée', () => {
    const e = [ligne('a'), ligne('b')];
    reduireSeries(e, 0.5);
    expect(e.map((i) => i.series)).toEqual([3, 3]);
  });
});

describe('estimerDureeMin', () => {
  it('échauffement + séries × (travail + repos) ; chronométré : durée cible', () => {
    // pompes : 3 × (40 + 60) = 300 s ; planche : 2 × (45 + 30) = 150 s ; total 450 s = 7,5 min
    expect(
      estimerDureeMin([ligne('pompes', 3, 8, 12, 60), ligne('planche', 2, 30, 45, 30)], CATALOGUE, 5),
    ).toBe(12.5);
  });
});

describe('recuperationSuffisante', () => {
  const base = {
    dernierMuscles: ['pectoraux', 'triceps'],
    dernierDate: new Date('2026-11-09T10:00:00Z'),
    now: new Date('2026-11-10T10:00:00Z'),
  };
  it.each([
    ['pas de contrainte', ['pectoraux'], null, true],
    ['muscles différents', ['quadriceps'], 48, true],
    ['mêmes muscles, 24 h', ['pectoraux'], 48, false],
    ['mêmes muscles, exactement 48 h', ['pectoraux'], 24, true],
  ])('%s', (_nom, prochain, minH, attendu) => {
    expect(recuperationSuffisante({ ...base, prochainMuscles: prochain, minH })).toBe(attendu);
  });
  it('48 h écoulées', () => {
    expect(
      recuperationSuffisante({
        ...base,
        now: new Date('2026-11-11T10:00:00Z'),
        prochainMuscles: ['triceps'],
        minH: 48,
      }),
    ).toBe(true);
  });
});
