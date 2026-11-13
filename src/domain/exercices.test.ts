import {
  brouillonExerciceVide,
  construireExercicePerso,
  exerciceSchema,
  loadModeParDefaut,
  nouvelId,
  urlVideoValide,
} from './exercices';

const valide = () => ({
  ...brouillonExerciceVide(),
  nom: 'Pompes archer',
  muscles: ['pectoraux' as const],
  mouvement: 'poussee_horizontale' as const,
});

describe('urlVideoValide', () => {
  it.each([
    ['', true],
    ['https://exemple.fr/ma-video', true],
    ['http://exemple.fr/v', true],
    ['javascript:alert(1)', false],
    ['data:text/html,<b>x</b>', false],
    ['ftp://exemple.fr/v', false],
    ['pas une url', false],
  ])('%s -> %s', (url, attendu) => expect(urlVideoValide(url)).toBe(attendu));
});

describe('nouvelId', () => {
  it('produit des identifiants uniques acceptés par le schéma', () => {
    const a = nouvelId('perso');
    expect(a).toMatch(/^perso_[a-z0-9]+$/);
    expect(nouvelId('perso')).not.toBe(a);
  });
});

describe('loadModeParDefaut', () => {
  it.each([
    ['halteres', 'charge_par_main'],
    ['barre', 'charge_totale'],
    ['machine', 'charge_totale'],
    ['lest', 'lest_ajoute'],
    ['poids_du_corps', 'reps_seules'],
    ['elastique', 'reps_seules'],
  ] as const)('%s -> %s', (m, attendu) => expect(loadModeParDefaut(m)).toBe(attendu));
});

describe('construireExercicePerso', () => {
  it('fabrique un exercice personnalisé valide', () => {
    const e = construireExercicePerso({
      ...valide(),
      consignes: [' Garde le dos droit ', ''],
      videoUrl: ' https://exemple.fr/v ',
    });
    expect(e).toMatchObject({
      nom: 'Pompes archer',
      personnalise: true,
      videoUrl: 'https://exemple.fr/v',
      consignes: ['Garde le dos droit'],
    });
    expect(exerciceSchema.safeParse(e).success).toBe(true);
  });
  it('n’ajoute pas de lien vidéo quand il est vide', () => {
    expect(construireExercicePerso(valide()).videoUrl).toBeUndefined();
  });
  it('enregistre les accessoires nécessaires', () => {
    expect(construireExercicePerso({ ...valide(), accessoires: ['banc'] }).accessoires).toEqual(['banc']);
  });
  it.each([
    ['nom trop court', { nom: 'A' }],
    ['aucun muscle', { muscles: [] }],
    ['lien vidéo dangereux', { videoUrl: 'javascript:alert(1)' }],
    ['consigne trop longue', { consignes: ['x'.repeat(300)] }],
  ])('refuse : %s', (_nom, patch) => {
    expect(() => construireExercicePerso({ ...valide(), ...patch })).toThrow();
  });
});
