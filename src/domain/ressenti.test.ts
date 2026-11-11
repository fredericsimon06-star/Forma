import { doitAssouplir, zonesAlerte } from './ressenti';
import type { Ressenti, ZoneGene } from './types';

describe('doitAssouplir', () => {
  it.each([
    [[], false],
    [['trop_dur'], false],
    [['trop_dur', 'trop_dur'], true],
    [['trop_dur', 'bien', 'trop_dur'], true],
    [['bien', 'trop_dur', 'trop_dur'], true],
    [['trop_dur', 'bien', 'bien', 'trop_dur'], false], // la première sort de la fenêtre de 3
    [['trop_facile', 'trop_facile', 'bien'], false],
    [['trop_dur', 'trop_dur', 'trop_dur', 'bien', 'bien'], false],
  ] as [Ressenti[], boolean][])('%j -> %s', (ressentis, attendu) => {
    expect(doitAssouplir(ressentis)).toBe(attendu);
  });
});

describe('zonesAlerte', () => {
  it.each([
    [[], []],
    [['genoux', 'genoux'], []],
    [['genoux', 'genoux', 'genoux'], ['genoux']],
    [
      ['dos', 'genoux', 'dos', 'genoux', 'dos', 'epaules', 'epaules', 'epaules'],
      ['epaules', 'dos'],
    ],
    [['genoux', 'dos', 'genoux', 'dos', 'genoux'], ['genoux']],
  ] as [ZoneGene[], ZoneGene[]][])('%j -> %j', (genes, attendu) => {
    expect(zonesAlerte(genes)).toEqual(attendu);
  });
});
