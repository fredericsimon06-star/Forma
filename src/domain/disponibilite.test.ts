import { exerciceDisponible } from './disponibilite';
import { CATALOGUE_SEED } from '@/data/seed';

const ex = (id: string) => CATALOGUE_SEED[id]!;

describe('exerciceDisponible', () => {
  it('le poids du corps est toujours disponible', () => {
    expect(exerciceDisponible(ex('pompes'), { materiel: [] })).toBe(true);
  });
  it.each([
    ['goblet_squat', ['halteres'], true],
    ['goblet_squat', ['elastique'], false],
    ['squat_barre', ['halteres'], false],
    ['squat_barre', ['barre'], true],
  ] as const)('%s avec %j -> %s', (id, materiel, attendu) => {
    expect(exerciceDisponible(ex(id), { materiel })).toBe(attendu);
  });
  it('exige les accessoires', () => {
    expect(exerciceDisponible(ex('traction'), { materiel: [] })).toBe(false);
    expect(exerciceDisponible(ex('traction'), { materiel: [], accessoires: ['banc'] })).toBe(false);
    expect(exerciceDisponible(ex('traction'), { materiel: [], accessoires: ['barre_traction'] })).toBe(true);
    expect(exerciceDisponible(ex('hip_thrust_barre'), { materiel: ['barre'] })).toBe(false);
    expect(exerciceDisponible(ex('hip_thrust_barre'), { materiel: ['barre'], accessoires: ['banc'] })).toBe(
      true,
    );
  });
});
