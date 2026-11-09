import { ageBand } from './age';

const now = new Date('2026-11-09');
describe('ageBand', () => {
  it.each([
    [2010, null],
    [2008, '18-29'],
    [1997, '18-29'],
    [1996, '30-39'],
    [1986, '40-49'],
    [1976, '50-59'],
    [1966, '60+'],
  ])('année %i -> %s', (annee, attendu) => {
    expect(ageBand(annee, now)).toBe(attendu);
  });
});
