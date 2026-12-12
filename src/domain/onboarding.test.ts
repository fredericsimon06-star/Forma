import {
  anneeValide,
  brouillonVide,
  construireProfil,
  estMineur,
  parqAlerte,
  programmeRecommande,
  type Brouillon,
} from './onboarding';

const now = new Date('2026-11-09');
const complet = (): Brouillon => ({
  ...brouillonVide(),
  objectif: 'prise_de_muscle',
  level: 'intermediaire',
  materiel: ['poids_du_corps', 'halteres'],
  anneeNaissance: 1985,
});

describe('anneeValide', () => {
  it.each([
    [1985, true],
    [1899, false],
    [2027, false],
    [2026, true],
    [undefined, false],
    [1985.5, false],
  ])('%s -> %s', (a, ok) => {
    expect(anneeValide(a, now)).toBe(ok);
  });
});

describe('estMineur', () => {
  it('détecte les moins de 18 ans', () => {
    expect(estMineur(2010, now)).toBe(true);
    expect(estMineur(2008, now)).toBe(false);
  });
});

describe('parqAlerte', () => {
  it('vrai dès une réponse oui', () =>
    expect(parqAlerte({ vertiges: true, douleur_thoracique: false })).toBe(true));
  it('faux si tout est non ou vide', () => {
    expect(parqAlerte({ vertiges: false })).toBe(false);
    expect(parqAlerte({})).toBe(false);
  });
});

describe('programmeRecommande', () => {
  const base = {
    objectif: 'force',
    level: 'intermediaire',
    materiel: ['halteres'],
    seancesParSemaine: 3,
  } as const;
  it.each([
    [{ ...base, objectif: 'seche', seancesParSemaine: 3 }, 'seche_3j'],
    [{ ...base, objectif: 'seche', seancesParSemaine: 5 }, 'ppl_5_6j'],
    [{ ...base, materiel: ['poids_du_corps', 'elastique'] }, 'haut_du_corps_domicile'],
    [{ ...base, level: 'debutant', seancesParSemaine: 2 }, 'debutant_2j'],
    [{ ...base, seancesParSemaine: 2 }, 'full_body_3j'],
    [{ ...base, seancesParSemaine: 3 }, 'full_body_3j'],
    [{ ...base, seancesParSemaine: 4 }, 'upper_lower_4j'],
    [{ ...base, seancesParSemaine: 6 }, 'ppl_5_6j'],
    [{ ...base, level: 'debutant', seancesParSemaine: 5 }, 'upper_lower_4j'],
    // Nouveaux programmes femmes (domicile)
    [{ ...base, objectif: 'prise_de_muscle', materiel: ['poids_du_corps', 'elastique'], level: 'debutant', seancesParSemaine: 3 }, 'glutes_focus'],
    [{ ...base, objectif: 'prise_de_muscle', materiel: ['poids_du_corps', 'elastique'], level: 'intermediaire', seancesParSemaine: 3 }, 'body_sculpt_femme'],
  ] as const)('%j -> %s', (entree, attendu) => {
    expect(programmeRecommande({ ...entree, materiel: [...entree.materiel] })).toBe(attendu);
  });
});

describe('construireProfil', () => {
  it('construit un profil valide', () => {
    const p = construireProfil(complet(), 'auto', now);
    expect(p).toMatchObject({
      anneeNaissance: 1985,
      level: 'intermediaire',
      reglageAge: 'auto',
      parqAlerte: false,
      dureeMin: 45,
    });
  });
  it('mémorise seulement l’alerte santé, pas le détail des réponses', () => {
    const p = construireProfil({ ...complet(), parq: { vertiges: true } }, 'auto', now);
    expect(p.parqAlerte).toBe(true);
    expect(JSON.stringify(p)).not.toContain('vertiges');
  });
  const cas: [string, Partial<Brouillon>][] = [
    ['sans objectif', { objectif: undefined }],
    ['sans niveau', { level: undefined }],
    ['sans année', { anneeNaissance: undefined }],
    ['sans matériel', { materiel: [] }],
    ['année future', { anneeNaissance: 2030 }],
  ];
  it.each(cas)('refuse un brouillon incomplet (%s)', (_nom, patch) => {
    expect(() => construireProfil({ ...complet(), ...patch }, 'auto', now)).toThrow();
  });
});
