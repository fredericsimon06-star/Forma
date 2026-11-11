import { CATALOGUE } from './fixtures';
import { chargeTotaleKg, tonnageSerie, volumeSeance } from './volume';
import type { SetLog } from './types';

const ex = (id: string) => CATALOGUE[id]!;
const s = (reps: number | undefined, chargeKg?: number, done = true): SetLog => ({ reps, chargeKg, done });

describe('chargeTotaleKg', () => {
  it('haltères par main, bilatéral : ×2', () =>
    expect(chargeTotaleKg(s(10, 12), ex('developpe_halteres'))).toBe(24));
  it('unilatéral : ×1', () => expect(chargeTotaleKg(s(10, 12), ex('rowing_unilateral'))).toBe(12));
  it('charge totale : inchangée', () => expect(chargeTotaleKg(s(10, 20), ex('goblet_squat'))).toBe(20));
  it('sans charge saisie : undefined', () =>
    expect(chargeTotaleKg(s(10), ex('goblet_squat'))).toBeUndefined());
});

describe('tonnageSerie', () => {
  it.each([
    ['haltères par main', 'developpe_halteres', s(10, 12), 0, 240],
    ['unilatéral', 'rowing_unilateral', s(10, 12), 0, 120],
    ['charge totale', 'goblet_squat', s(10, 20), 0, 200],
    ['lesté avec poids de corps', 'pompes_lestees', s(8, 10), 80, 720],
    ['lesté sans poids de corps', 'pompes_lestees', s(8, 10), 0, 80],
    ['assisté', 'traction_assistee', s(5, 20), 80, 300],
    ['assistance supérieure au poids de corps', 'traction_assistee', s(5, 90), 80, 0],
    ['poids du corps seul', 'pompes', s(12), 80, 0],
    ['chronométré', 'planche', { dureeS: 45, done: true }, 80, 0],
    ['série non validée', 'goblet_squat', s(10, 20, false), 0, 0],
    ['répétitions absentes', 'goblet_squat', { chargeKg: 20, done: true }, 0, 0],
    ['0 répétition', 'goblet_squat', s(0, 20), 0, 0],
  ])('%s', (_nom, id, serie, poids, attendu) => {
    expect(tonnageSerie(serie, ex(id), poids)).toBe(attendu);
  });
  it('arrondit à 2 décimales', () => expect(tonnageSerie(s(3, 7.333), ex('goblet_squat'))).toBe(22));
});

describe('volumeSeance', () => {
  const exercices = [
    { exerciseId: 'pompes', sets: [s(10), s(10), s(8)] },
    { exerciseId: 'goblet_squat', sets: [s(10, 20), s(10, 20), s(10, 20, false)] },
    {
      exerciseId: 'planche',
      sets: [
        { dureeS: 30, done: true },
        { dureeS: 30, done: true },
      ],
    },
    { exerciseId: 'inconnu', sets: [s(5)] },
  ];
  it('additionne tonnage, répétitions, séries et temps de travail (validées uniquement)', () => {
    expect(volumeSeance(exercices, CATALOGUE)).toEqual({
      tonnageKg: 400,
      repetitions: 48,
      series: 7,
      dureeTravailS: 60,
    });
  });
  it('séance vide', () => {
    expect(volumeSeance([], CATALOGUE)).toEqual({
      tonnageKg: 0,
      repetitions: 0,
      series: 0,
      dureeTravailS: 0,
    });
  });
  it('prend en compte le poids de corps pour le lesté', () => {
    const v = volumeSeance([{ exerciseId: 'pompes_lestees', sets: [s(10, 10)] }], CATALOGUE, 80);
    expect(v.tonnageKg).toBe(900);
  });
});
