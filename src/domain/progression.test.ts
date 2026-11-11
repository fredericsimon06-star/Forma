import { CONFIG } from './config';
import { CATALOGUE } from './fixtures';
import { clePalier, palierKg, proposerProgression, type EntreeProgression } from './progression';
import type { AgeBand, Equipment, Exercise, SessionTemplateItem, SetLog } from './types';

const ex = (id: string): Exercise => CATALOGUE[id]!;
const MATERIEL: Equipment[] = ['poids_du_corps', 'halteres', 'elastique', 'barre', 'machine'];
const set = (reps: number, chargeKg?: number, extra: Partial<SetLog> = {}): SetLog => ({
  reps,
  chargeKg,
  done: true,
  ...extra,
});
const item = (exerciseId: string, series: number, repsMin: number, repsMax: number): SessionTemplateItem => ({
  exerciseId,
  series,
  repsMin,
  repsMax,
  reposS: 60,
});

function proposer(
  id: string,
  it: SessionTemplateItem,
  sets: SetLog[],
  o: Partial<EntreeProgression> & { bande?: AgeBand } = {},
) {
  return proposerProgression({
    item: it,
    exercise: ex(id),
    sets,
    bande: '30-39',
    materiel: MATERIEL,
    catalogue: CATALOGUE,
    ...o,
  });
}

describe('palierKg', () => {
  it.each([
    ['halteres', '18-29', 2],
    ['halteres', '40-49', 2],
    ['halteres', '50-59', 1],
    ['halteres', '60+', 1],
    ['barre', '30-39', 2.5],
    ['barre', '50-59', 1.25],
    ['machine', '18-29', 5],
    ['machine', '60+', 2.5],
    ['lest', '30-39', 2],
    ['lest', '50-59', 1],
    ['assistance', '40-49', 5],
    ['assistance', '60+', 2.5],
  ] as const)('%s à %s -> %s kg', (cle, bande, attendu) => {
    expect(palierKg(cle, bande)).toBe(attendu);
  });
  it('lit la configuration (modifiable sans toucher au code)', () => {
    const config = { ...CONFIG, paliersKg: { ...CONFIG.paliersKg, halteres: 1.25 } };
    expect(palierKg('halteres', '30-39', config)).toBe(1.25);
    expect(palierKg('halteres', '60+', config)).toBe(0.75);
  });
  it('ne descend jamais sous 0,25 kg', () => {
    const config = { ...CONFIG, paliersKg: { ...CONFIG.paliersKg, lest: 0.1 } };
    expect(palierKg('lest', '60+', config)).toBe(0.25);
  });
});

describe('clePalier', () => {
  it.each([
    ['goblet_squat', 'halteres'],
    ['developpe_halteres', 'halteres'],
    ['souleve_de_terre', 'barre'],
    ['traction_assistee', 'assistance'],
    ['pompes_lestees', 'lest'],
    ['pompes', null],
    ['planche', null],
  ])('%s -> %s', (id, attendu) => {
    expect(clePalier(ex(id))).toBe(attendu);
  });
});

describe('proposerProgression — exercices chargés', () => {
  const goblet = item('goblet_squat', 3, 6, 8);

  it('toutes les séries à repsMax : +1 palier', () => {
    expect(proposer('goblet_squat', goblet, [set(8, 20), set(8, 20), set(8, 20)])).toEqual({
      type: 'augmenter_charge',
      chargeKg: 22,
      deltaKg: 2,
    });
  });
  it('palier plus petit à partir de 50 ans', () => {
    expect(
      proposer('goblet_squat', goblet, [set(8, 20), set(8, 20), set(8, 20)], { bande: '50-59' }),
    ).toEqual({
      type: 'augmenter_charge',
      chargeKg: 21,
      deltaKg: 1,
    });
  });
  it.each([
    ['une série sous repsMax', [set(8, 20), set(8, 20), set(7, 20)]],
    ['moins de séries que prévu', [set(8, 20), set(8, 20)]],
  ])('garde la charge : %s', (_nom, sets) => {
    expect(proposer('goblet_squat', goblet, sets)).toEqual({
      type: 'maintenir',
      raison: 'objectif_non_atteint',
    });
  });
  it('dépasser repsMax compte aussi', () => {
    expect(proposer('goblet_squat', goblet, [set(10, 20), set(9, 20), set(8, 20)]).type).toBe(
      'augmenter_charge',
    );
  });
  it('ignore les séries non validées', () => {
    const sets = [set(8, 20), set(8, 20), set(8, 20), { reps: 3, chargeKg: 20, done: false }];
    expect(proposer('goblet_squat', goblet, sets).type).toBe('augmenter_charge');
  });
  it('aucune série validée', () => {
    expect(proposer('goblet_squat', goblet, [])).toEqual({ type: 'maintenir', raison: 'aucune_serie' });
    expect(proposer('goblet_squat', goblet, [{ reps: 8, chargeKg: 20, done: false }])).toEqual({
      type: 'maintenir',
      raison: 'aucune_serie',
    });
  });
  it('charge non saisie', () => {
    expect(proposer('goblet_squat', goblet, [set(8), set(8), set(8)])).toEqual({
      type: 'maintenir',
      raison: 'donnees_incompletes',
    });
  });
  it('charges variables : part de la plus lourde', () => {
    expect(proposer('goblet_squat', goblet, [set(8, 20), set(8, 22), set(8, 22)])).toMatchObject({
      chargeKg: 24,
    });
  });
  it('haltères par main : la suggestion reste par main', () => {
    expect(
      proposer('developpe_halteres', item('developpe_halteres', 3, 8, 12), [
        set(12, 10),
        set(12, 10),
        set(12, 10),
      ]),
    ).toEqual({
      type: 'augmenter_charge',
      chargeKg: 12,
      deltaKg: 2,
    });
  });
  it.each([
    ['30-39', 102.5],
    ['60+', 101.25],
  ] as const)('barre à %s', (bande, attendu) => {
    expect(
      proposer(
        'souleve_de_terre',
        item('souleve_de_terre', 3, 5, 8),
        [set(8, 100), set(8, 100), set(8, 100)],
        { bande },
      ),
    ).toMatchObject({
      chargeKg: attendu,
    });
  });
  it('machine : palier de 5 kg (2,5 kg après 50 ans)', () => {
    const machine = { ...ex('souleve_de_terre'), equipment: 'machine' } as Exercise;
    const sets = [set(8, 60), set(8, 60), set(8, 60)];
    const base = {
      item: item('x', 3, 5, 8),
      exercise: machine,
      sets,
      materiel: MATERIEL,
      catalogue: CATALOGUE,
    };
    expect(proposerProgression({ ...base, bande: '30-39' })).toMatchObject({ chargeKg: 65, deltaKg: 5 });
    expect(proposerProgression({ ...base, bande: '60+' })).toMatchObject({ chargeKg: 62.5, deltaKg: 2.5 });
  });
  it('lesté : +1 palier de lest', () => {
    const it = item('pompes_lestees', 3, 8, 12);
    expect(proposer('pompes_lestees', it, [set(12, 10), set(12, 10), set(12, 10)])).toEqual({
      type: 'augmenter_charge',
      chargeKg: 12,
      deltaKg: 2,
    });
    expect(
      proposer('pompes_lestees', it, [set(12, 10), set(12, 10), set(12, 10)], { bande: '50-59' }),
    ).toMatchObject({ chargeKg: 11 });
  });
  it('lesté sans lest saisi : on part de 0', () => {
    expect(
      proposer('pompes_lestees', item('pompes_lestees', 3, 8, 12), [set(12), set(12), set(12)]),
    ).toMatchObject({ chargeKg: 2 });
  });
});

describe('proposerProgression — assisté', () => {
  const traction = item('traction_assistee', 3, 6, 10);
  it('réduit l’assistance d’un palier (part de la série la moins aidée)', () => {
    expect(proposer('traction_assistee', traction, [set(10, 30), set(10, 25), set(10, 25)])).toEqual({
      type: 'reduire_assistance',
      chargeKg: 20,
      deltaKg: 5,
    });
  });
  it('palier plus petit après 50 ans', () => {
    expect(
      proposer('traction_assistee', traction, [set(10, 30), set(10, 30), set(10, 30)], { bande: '50-59' }),
    ).toMatchObject({ chargeKg: 27.5, deltaKg: 2.5 });
  });
  it('ne passe jamais sous 0', () => {
    expect(proposer('traction_assistee', traction, [set(10, 2), set(10, 2), set(10, 2)])).toEqual({
      type: 'reduire_assistance',
      chargeKg: 0,
      deltaKg: 2,
    });
  });
  it('sans assistance : passe à la variante plus difficile', () => {
    expect(proposer('traction_assistee', traction, [set(10, 0), set(10, 0), set(10, 0)])).toEqual({
      type: 'variante_plus_difficile',
      exerciseId: 'traction',
    });
  });
  it('assistance non saisie', () => {
    expect(proposer('traction_assistee', traction, [set(10), set(10), set(10)])).toEqual({
      type: 'maintenir',
      raison: 'donnees_incompletes',
    });
  });
});

describe('proposerProgression — poids du corps', () => {
  const pompes = item('pompes', 3, 8, 12);
  const max = [set(12), set(12), set(12)];
  it('propose la variante plus difficile', () => {
    expect(proposer('pompes', pompes, max)).toEqual({
      type: 'variante_plus_difficile',
      exerciseId: 'pompes_pieds_sureleves',
    });
  });
  it('n’avance pas tant que toutes les séries ne sont pas au max', () => {
    expect(proposer('pompes', pompes, [set(12), set(12), set(11)])).toEqual({
      type: 'maintenir',
      raison: 'objectif_non_atteint',
    });
  });
  it('l’échelle continue vers le lest seulement si l’utilisateur en a', () => {
    const it = item('pompes_pieds_sureleves', 3, 8, 12);
    expect(proposer('pompes_pieds_sureleves', it, max)).toEqual({
      type: 'maintenir',
      raison: 'aucune_variante_disponible',
    });
    expect(proposer('pompes_pieds_sureleves', it, max, { materiel: [...MATERIEL, 'lest'] })).toEqual({
      type: 'variante_plus_difficile',
      exerciseId: 'pompes_lestees',
    });
  });
  it('sans variante : ajoute un lest si disponible, sinon maintient', () => {
    const it = item('squat_chaise', 3, 10, 15);
    const sets = [set(15), set(15), set(15)];
    expect(proposer('squat_chaise', it, sets, { materiel: [...MATERIEL, 'lest'] })).toEqual({
      type: 'ajouter_lest',
      chargeKg: 2,
    });
    expect(proposer('squat_chaise', it, sets)).toEqual({
      type: 'maintenir',
      raison: 'aucune_variante_disponible',
    });
  });
  it('ignore une variante absente du catalogue', () => {
    const bancal = { ...ex('pompes'), variantes: { plusDifficile: ['nexiste_pas'] } };
    expect(proposer('pompes', pompes, max, { exercise: bancal })).toEqual({
      type: 'maintenir',
      raison: 'aucune_variante_disponible',
    });
  });
});

describe('proposerProgression — chronométré', () => {
  const planche = item('planche', 3, 30, 45);
  it('toutes les séries à la durée cible : +5 s', () => {
    const sets = [0, 1, 2].map(() => ({ dureeS: 45, done: true }));
    expect(proposer('planche', planche, sets)).toEqual({ type: 'augmenter_duree', dureeS: 50 });
  });
  it('durée non atteinte : on maintient', () => {
    const sets = [
      { dureeS: 45, done: true },
      { dureeS: 45, done: true },
      { dureeS: 40, done: true },
    ];
    expect(proposer('planche', planche, sets)).toEqual({ type: 'maintenir', raison: 'objectif_non_atteint' });
  });
});

describe('proposerProgression — unilatéral', () => {
  const rowing = item('rowing_unilateral', 3, 8, 12);
  const cote = (c: 'G' | 'D', reps: number) => set(reps, 16, { cote: c });
  it('exige toutes les séries des deux côtés', () => {
    const ok = [cote('G', 12), cote('G', 12), cote('G', 12), cote('D', 12), cote('D', 12), cote('D', 12)];
    expect(proposer('rowing_unilateral', rowing, ok)).toEqual({
      type: 'augmenter_charge',
      chargeKg: 18,
      deltaKg: 2,
    });
  });
  it('un seul côté fait : on maintient', () => {
    expect(proposer('rowing_unilateral', rowing, [cote('G', 12), cote('G', 12), cote('G', 12)])).toEqual({
      type: 'maintenir',
      raison: 'objectif_non_atteint',
    });
  });
  it('côté plus faible sous repsMax : on maintient', () => {
    const sets = [cote('G', 12), cote('G', 12), cote('G', 12), cote('D', 12), cote('D', 11), cote('D', 12)];
    expect(proposer('rowing_unilateral', rowing, sets).type).toBe('maintenir');
  });
  it('séries sans côté renseigné : traitées comme un seul groupe', () => {
    expect(proposer('rowing_unilateral', rowing, [set(12, 16), set(12, 16), set(12, 16)]).type).toBe(
      'augmenter_charge',
    );
  });
});
