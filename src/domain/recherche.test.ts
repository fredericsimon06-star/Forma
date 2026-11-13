import { EXERCICES_SEED, CATALOGUE_SEED } from '@/data/seed';
import { alternativesMemeMouvement, normaliser, rechercherExercices } from './recherche';
import { fr } from '@/i18n/fr';

const noms = (l: { nom: string }[]) => l.map((e) => e.nom);
const lib = (table: Record<string, string>, cle: string) => table[cle] ?? cle;
const libelles = (e: (typeof EXERCICES_SEED)[number]) => [
  lib(fr.bibliotheque.materiel, e.equipment),
  ...e.muscles.map((m) => lib(fr.bibliotheque.muscles, m)),
  lib(fr.bibliotheque.mouvements, e.mouvement),
];

describe('normaliser', () => {
  it('ignore casse et accents', () => expect(normaliser('  Épaules Élevées ')).toBe('epaules elevees'));
});

describe('rechercherExercices', () => {
  it('sans filtre : tout, trié par nom', () => {
    const r = rechercherExercices(EXERCICES_SEED, {});
    expect(r).toHaveLength(EXERCICES_SEED.length);
    expect(noms(r)).toEqual([...noms(r)].sort((a, b) => a.localeCompare(b, 'fr')));
  });
  it('par nom, sans tenir compte des accents ni de la casse', () => {
    expect(noms(rechercherExercices(EXERCICES_SEED, { texte: 'SOULEVE' }))).toContain(
      'Soulevé de terre à la barre',
    );
  });
  it('par muscle (libellé français)', () => {
    const r = rechercherExercices(EXERCICES_SEED, { texte: 'pectoraux' }, libelles);
    expect(r.length).toBeGreaterThan(5);
    expect(r.every((e) => e.muscles.includes('pectoraux'))).toBe(true);
  });
  it('par matériel (libellé français)', () => {
    const r = rechercherExercices(EXERCICES_SEED, { texte: 'haltères' }, libelles);
    expect(r.length).toBeGreaterThan(5);
    expect(r.every((e) => e.equipment === 'halteres')).toBe(true);
  });
  it('plusieurs mots : tous doivent correspondre', () => {
    const r = rechercherExercices(EXERCICES_SEED, { texte: 'curl haltères' }, libelles);
    expect(noms(r)).toEqual(expect.arrayContaining(['Curl aux haltères', 'Curl marteau']));
    expect(r.every((e) => e.equipment === 'halteres')).toBe(true);
  });
  it('par mouvement (identifiant)', () => {
    const r = rechercherExercices(EXERCICES_SEED, { texte: 'poussee horizontale' });
    expect(r.every((e) => e.mouvement === 'poussee_horizontale')).toBe(true);
  });
  it('filtres matériel, muscle et mouvement combinés', () => {
    const r = rechercherExercices(EXERCICES_SEED, {
      equipment: 'elastique',
      muscle: 'dos',
      mouvement: 'tirage_horizontal',
    });
    expect(noms(r)).toEqual(expect.arrayContaining(['Rowing à l’élastique', 'Face pull à l’élastique']));
    expect(r.every((e) => e.equipment === 'elastique' && e.muscles.includes('dos'))).toBe(true);
  });
  it('seulement les exercices réalisables avec le matériel déclaré', () => {
    const r = rechercherExercices(EXERCICES_SEED, {
      disponibles: { materiel: ['poids_du_corps', 'elastique'], accessoires: [] },
    });
    expect(
      r.every((e) => ['poids_du_corps', 'elastique'].includes(e.equipment) && !e.accessoires?.length),
    ).toBe(true);
    expect(noms(r)).not.toContain('Traction');
    expect(noms(r)).toContain('Pompes');
  });
  it('les noms qui commencent par la recherche passent en premier', () => {
    expect(
      rechercherExercices(EXERCICES_SEED, { texte: 'pompes' })[0]?.nom.toLowerCase().startsWith('pompes'),
    ).toBe(true);
  });
  it('exercices personnalisés seulement', () => {
    const perso = { ...EXERCICES_SEED[0]!, id: 'perso_x', personnalise: true };
    expect(rechercherExercices([...EXERCICES_SEED, perso], { personnaliseSeul: true })).toEqual([perso]);
  });
  it('aucun résultat', () => expect(rechercherExercices(EXERCICES_SEED, { texte: 'zzzz' })).toEqual([]));
});

describe('alternativesMemeMouvement', () => {
  it('propose le même mouvement avec un autre matériel, poids du corps d’abord', () => {
    const alt = alternativesMemeMouvement(CATALOGUE_SEED.goblet_squat!, CATALOGUE_SEED);
    expect(alt.every((e) => e.mouvement === 'squat' && e.id !== 'goblet_squat')).toBe(true);
    expect(alt[0]?.equipment).toBe('poids_du_corps');
    expect(alt.map((e) => e.equipment)).toContain('machine');
  });
  it('respecte le matériel disponible', () => {
    const alt = alternativesMemeMouvement(CATALOGUE_SEED.developpe_sol_halteres!, CATALOGUE_SEED, {
      materiel: ['poids_du_corps', 'elastique'],
    });
    expect(alt.every((e) => ['poids_du_corps', 'elastique'].includes(e.equipment))).toBe(true);
    expect(alt.map((e) => e.id)).toContain('pompes');
  });
});
