import { CATALOGUE } from './fixtures';
import { epley, meilleur1RM, REPS_MAX_EPLEY } from './rm';
import type { SetLog } from './types';

const s = (reps: number, chargeKg: number, done = true): SetLog => ({ reps, chargeKg, done });
const ex = (id: string) => CATALOGUE[id]!;

describe('epley', () => {
  it.each([
    [100, 5, 116.7],
    [100, 1, 100],
    [60, 10, 80],
    [100, REPS_MAX_EPLEY, 140],
    [22.5, 3, 24.8],
  ])('%s kg × %s reps -> %s', (charge, reps, attendu) => {
    expect(epley(charge, reps)).toBe(attendu);
  });

  it.each([
    ['charge nulle', 0, 5],
    ['charge négative', -10, 5],
    ['0 répétition', 100, 0],
    ['répétitions décimales', 100, 2.5],
    ['au-delà de 12 répétitions (peu fiable)', 100, 13],
    ['NaN', Number.NaN, 5],
  ])('retourne null : %s', (_nom, charge, reps) => {
    expect(epley(charge, reps)).toBeNull();
  });
});

describe('meilleur1RM', () => {
  it('prend la meilleure estimation parmi les séries validées', () => {
    expect(meilleur1RM([s(8, 20), s(5, 24)], ex('goblet_squat'))).toBe(28);
  });
  it('ignore les séries non validées', () => {
    expect(meilleur1RM([s(5, 100, false), s(5, 20)], ex('goblet_squat'))).toBe(23.3);
  });
  it('haltères par main (bilatéral) : utilise la charge totale', () => {
    expect(meilleur1RM([s(8, 10)], ex('developpe_halteres'))).toBe(25.3); // 2 × 10 kg
  });
  it('unilatéral : pas de doublement', () => {
    expect(meilleur1RM([s(10, 16)], ex('rowing_unilateral'))).toBe(21.3);
  });
  it('lesté : estimé sur la charge ajoutée', () => {
    expect(meilleur1RM([s(5, 10)], ex('pompes_lestees'))).toBe(11.7);
  });
  it.each(['pompes', 'planche', 'traction_assistee'])('null pour %s (pas de 1RM sur charge)', (id) => {
    expect(meilleur1RM([s(5, 10)], ex(id))).toBeNull();
  });
  it('null si aucune série exploitable', () => {
    expect(meilleur1RM([], ex('goblet_squat'))).toBeNull();
    expect(meilleur1RM([s(15, 20)], ex('goblet_squat'))).toBeNull();
    expect(meilleur1RM([{ reps: 5, done: true }], ex('goblet_squat'))).toBeNull();
  });
});
