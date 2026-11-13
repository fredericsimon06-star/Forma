import { CATALOGUE_SEED, PROGRAMMES_SEED } from '@/data/seed';
import {
  ajouterItem,
  ajouterSeance,
  deplacer,
  itemParDefaut,
  modifierItem,
  modifierSeance,
  remplacerExercice,
  supprimerItem,
  supprimerSeance,
} from './editeur';
import type { SessionTemplateItem } from './types';

const it_ = (id: string): SessionTemplateItem => ({
  exerciseId: id,
  series: 3,
  repsMin: 8,
  repsMax: 12,
  reposS: 60,
});
const liste = ['a', 'b', 'c', 'd'].map(it_);
const ordre = (l: SessionTemplateItem[]) => l.map((i) => i.exerciseId).join('');

describe('deplacer', () => {
  it.each([
    [0, 2, 'bcad'],
    [3, 0, 'dabc'],
    [1, 2, 'acbd'],
    [2, 2, 'abcd'],
    [-1, 2, 'abcd'],
    [0, 9, 'abcd'],
  ])('%s → %s : %s', (de, vers, attendu) => {
    expect(ordre(deplacer(liste, de, vers))).toBe(attendu);
  });
  it('ne modifie pas la liste d’origine', () => {
    deplacer(liste, 0, 3);
    expect(ordre(liste)).toBe('abcd');
  });
});

describe('itemParDefaut / ajouterItem', () => {
  it('3 séries de 8 à 12 répétitions pour un exercice classique', () => {
    expect(itemParDefaut(CATALOGUE_SEED.pompes!)).toEqual({
      exerciseId: 'pompes',
      series: 3,
      repsMin: 8,
      repsMax: 12,
      reposS: 60,
    });
  });
  it('30 à 45 secondes pour un exercice chronométré', () => {
    expect(itemParDefaut(CATALOGUE_SEED.planche!)).toMatchObject({ repsMin: 30, repsMax: 45 });
  });
  it('ajoute à la fin', () => {
    const r = ajouterItem(liste, CATALOGUE_SEED.planche!);
    expect(r).toHaveLength(5);
    expect(r[4]?.exerciseId).toBe('planche');
  });
});

describe('supprimerItem', () => {
  it('retire l’élément visé', () => expect(ordre(supprimerItem(liste, 1))).toBe('acd'));
});

describe('modifierItem', () => {
  it('modifie séries, répétitions et repos', () => {
    expect(modifierItem(liste, 0, { series: 5, reposS: 90 })[0]).toMatchObject({ series: 5, reposS: 90 });
  });
  it.each([
    [{ series: 0 }, 'series', 1],
    [{ series: 50 }, 'series', 10],
    [{ reposS: -10 }, 'reposS', 0],
    [{ reposS: 5000 }, 'reposS', 600],
  ] as const)('borne %j', (patch, champ, attendu) => {
    expect(modifierItem(liste, 0, patch)[0]?.[champ]).toBe(attendu);
  });
  it('garde repsMin ≤ repsMax quand on baisse repsMax', () => {
    const r = modifierItem(liste, 0, { repsMax: 5 })[0]!;
    expect(r.repsMin).toBeLessThanOrEqual(r.repsMax);
    expect(r.repsMax).toBe(5);
  });
  it('relève repsMax quand on monte repsMin au-dessus', () => {
    const r = modifierItem(liste, 0, { repsMin: 20 })[0]!;
    expect(r).toMatchObject({ repsMin: 20, repsMax: 20 });
  });
  it('arrondit les valeurs décimales', () =>
    expect(modifierItem(liste, 0, { series: 3.6 })[0]?.series).toBe(4));
  it('ne touche pas aux autres éléments', () => {
    const r = modifierItem(liste, 1, { series: 6 });
    expect(r[0]).toEqual(liste[0]);
    expect(r[2]).toEqual(liste[2]);
  });
});

describe('remplacerExercice', () => {
  it('change l’exercice en gardant la prescription', () => {
    const r = remplacerExercice(liste, 2, 'z');
    expect(r[2]).toEqual({ ...liste[2], exerciseId: 'z' });
  });
});

describe('séances', () => {
  const p = () => structuredClone(PROGRAMMES_SEED.find((x) => x.id === 'debutant_2j')!);
  it('ajoute une séance vide nommée et ajuste le nombre de jours', () => {
    const r = ajouterSeance(p());
    expect(r.seances).toHaveLength(3);
    expect(r.seances[2]).toEqual({ id: 'C', nom: 'Séance C', items: [] });
    expect(r.joursMax).toBe(3);
  });
  it('plafonne à 7 séances', () => {
    let r = p();
    for (let i = 0; i < 10; i++) r = ajouterSeance(r);
    expect(r.seances).toHaveLength(7);
  });
  it('supprime une séance mais jamais la dernière', () => {
    const r = supprimerSeance(p(), 0);
    expect(r.seances.map((s) => s.id)).toEqual(['B']);
    expect(r.joursMin).toBe(1);
    expect(supprimerSeance(r, 0).seances).toHaveLength(1);
  });
  it('renomme une séance', () => {
    expect(modifierSeance(p(), 1, { nom: 'Jambes' }).seances[1]?.nom).toBe('Jambes');
  });
});
