import { PROGRAMMES_SEED, CATALOGUE_SEED } from '@/data/seed';
import {
  CYCLE_SEMAINES,
  dupliquerProgramme,
  dureeProgrammeMin,
  dureeSeanceMin,
  filtrerProgrammes,
  materielRequis,
  musclesSeance,
  planifierCycle,
  programmeCompatible,
  validerProgramme,
} from './programmes';
import type { Programme } from './types';

const prog = (id: string): Programme => PROGRAMMES_SEED.find((p) => p.id === id)!;
const ids = (l: Programme[]) => l.map((p) => p.id);
const TOUT = {
  materiel: ['poids_du_corps', 'halteres', 'elastique', 'barre', 'machine', 'lest'] as const,
  accessoires: ['banc', 'barre_traction'] as const,
};

describe('materielRequis', () => {
  it('Full Body : poids du corps, élastique, haltères, sans accessoire', () => {
    expect(materielRequis(prog('full_body_3j'), CATALOGUE_SEED)).toEqual({
      materiel: ['poids_du_corps', 'elastique', 'halteres'],
      accessoires: [],
    });
  });
  it('PPL : barre, machine et accessoires', () => {
    const r = materielRequis(prog('ppl_5_6j'), CATALOGUE_SEED);
    expect(r.materiel).toEqual(expect.arrayContaining(['barre', 'machine', 'halteres']));
    expect(r.accessoires).toEqual(['barre_traction', 'banc']);
  });
});

describe('programmeCompatible', () => {
  it('accepte avec le bon matériel', () => {
    expect(
      programmeCompatible(prog('full_body_3j'), CATALOGUE_SEED, { materiel: ['halteres', 'elastique'] }),
    ).toBe(true);
  });
  it('refuse s’il manque un matériel ou un accessoire', () => {
    expect(programmeCompatible(prog('full_body_3j'), CATALOGUE_SEED, { materiel: ['halteres'] })).toBe(false);
    expect(
      programmeCompatible(prog('ppl_5_6j'), CATALOGUE_SEED, {
        materiel: ['halteres', 'barre', 'machine', 'elastique'],
      }),
    ).toBe(false);
    expect(programmeCompatible(prog('ppl_5_6j'), CATALOGUE_SEED, TOUT)).toBe(true);
  });
});

describe('filtrerProgrammes', () => {
  const tous = PROGRAMMES_SEED;
  it('sans filtre : tout', () =>
    expect(filtrerProgrammes(tous, {}, CATALOGUE_SEED)).toHaveLength(tous.length));
  it('par objectif', () => {
    expect(ids(filtrerProgrammes(tous, { objectif: 'seche' }, CATALOGUE_SEED)).sort()).toEqual([
      'body_sculpt_femme',
      'debutant_2j',
      'seche_3j',
    ]);
  });
  it('par niveau', () => {
    const r = ids(filtrerProgrammes(tous, { niveau: 'confirme' }, CATALOGUE_SEED));
    expect(r.sort()).toEqual(['glutes_focus', 'ppl_5_6j', 'upper_lower_4j']);
  });
  it.each([
    [2, ['debutant_2j', 'fessiers_abdos', 'post_partum']],
    [3, ['fessiers_abdos', 'full_body_3j', 'haut_du_corps_domicile', 'seche_3j', 'body_sculpt_femme', 'glutes_focus', 'post_partum']],
    [4, ['upper_lower_4j', 'glutes_focus']],
    [6, ['ppl_5_6j']],
    [7, []],
  ])('pour %s jours', (jours, attendu) => {
    expect(ids(filtrerProgrammes(tous, { jours }, CATALOGUE_SEED)).sort()).toEqual([...attendu].sort());
  });
  it('par matériel : à domicile avec des élastiques', () => {
    const r = ids(
      filtrerProgrammes(tous, { materiel: { materiel: ['poids_du_corps', 'elastique'] } }, CATALOGUE_SEED),
    );
    expect(r.sort()).toEqual(['haut_du_corps_domicile']);
  });
  it('par durée maximale de séance', () => {
    const court = filtrerProgrammes(tous, { dureeMaxMin: 35 }, CATALOGUE_SEED);
    expect(court.length).toBeGreaterThan(0);
    for (const p of court) expect(dureeProgrammeMin(p, CATALOGUE_SEED).max).toBeLessThanOrEqual(35);
    expect(ids(filtrerProgrammes(tous, { dureeMaxMin: 10 }, CATALOGUE_SEED))).toEqual([]);
  });
  it('filtres combinés', () => {
    expect(
      ids(
        filtrerProgrammes(
          tous,
          { objectif: 'prise_de_muscle', niveau: 'debutant', jours: 3, materiel: TOUT },
          CATALOGUE_SEED,
        ),
      ).sort(),
    ).toEqual(['body_sculpt_femme', 'fessiers_abdos', 'full_body_3j', 'glutes_focus', 'haut_du_corps_domicile'].sort());
  });
});

describe('durées et muscles', () => {
  it('durée de séance cohérente avec l’échauffement', () => {
    const s = prog('full_body_3j').seances[0]!;
    expect(dureeSeanceMin(s, CATALOGUE_SEED, 12)).toBeGreaterThan(dureeSeanceMin(s, CATALOGUE_SEED, 5));
  });
  it('plage de durées du programme', () => {
    const d = dureeProgrammeMin(prog('upper_lower_4j'), CATALOGUE_SEED);
    expect(d.min).toBeLessThanOrEqual(d.max);
    expect(d.min).toBeGreaterThan(20);
  });
  it('muscles d’une séance, sans doublon', () => {
    const m = musclesSeance(prog('full_body_3j').seances[0]!, CATALOGUE_SEED);
    expect(new Set(m).size).toBe(m.length);
    expect(m).toEqual(expect.arrayContaining(['quadriceps', 'pectoraux', 'dos', 'abdos']));
  });
});

describe('planifierCycle', () => {
  it('3 séances sur 3 jours : A, B, C chaque semaine pendant 4 semaines', () => {
    const c = planifierCycle(prog('full_body_3j'), 3);
    expect(c).toHaveLength(CYCLE_SEMAINES);
    for (const semaine of c) expect(semaine.map((s) => s.id)).toEqual(['A', 'B', 'C']);
  });
  it('PPL à 6 jours : les six séances chaque semaine', () => {
    expect(planifierCycle(prog('ppl_5_6j'), 6)[0]!.map((s) => s.id)).toEqual([
      'PA',
      'TA',
      'JA',
      'PB',
      'TB',
      'JB',
    ]);
  });
  it('PPL à 5 jours : la rotation continue d’une semaine à l’autre', () => {
    const c = planifierCycle(prog('ppl_5_6j'), 5).map((w) => w.map((s) => s.id));
    expect(c[0]).toEqual(['PA', 'TA', 'JA', 'PB', 'TB']);
    expect(c[1]).toEqual(['JB', 'PA', 'TA', 'JA', 'PB']);
    expect(c).toHaveLength(4);
  });
  it('ramène le nombre de jours dans la plage du programme', () => {
    expect(planifierCycle(prog('upper_lower_4j'), 6)[0]).toHaveLength(4);
    expect(planifierCycle(prog('ppl_5_6j'), 2)[0]).toHaveLength(5);
  });
  it('Upper/Lower alterne haut et bas', () => {
    expect(planifierCycle(prog('upper_lower_4j'), 4)[0]!.map((s) => s.id)).toEqual(['U1', 'L1', 'U2', 'L2']);
  });
});

describe('dupliquerProgramme', () => {
  it('crée une copie indépendante marquée personnalisée', () => {
    const o = prog('full_body_3j');
    const c = dupliquerProgramme(o, 'perso_1');
    expect(c).toMatchObject({ id: 'perso_1', nom: 'Full Body 3 jours (copie)', personnalise: true });
    c.seances[0]!.items[0]!.series = 9;
    expect(o.seances[0]!.items[0]!.series).toBe(3);
    expect(o.personnalise).toBeUndefined();
  });
  it('permet un nom personnalisé', () => {
    expect(dupliquerProgramme(prog('seche_3j'), 'x', 'Ma sèche').nom).toBe('Ma sèche');
  });
});

describe('validerProgramme', () => {
  const base = () => dupliquerProgramme(prog('debutant_2j'), 'perso_ok', 'Mon programme');
  it('accepte un programme valide', () =>
    expect(validerProgramme(base(), CATALOGUE_SEED).nom).toBe('Mon programme'));
  it.each([
    [
      'nom vide',
      (p: Programme) => {
        p.nom = ' ';
      },
    ],
    [
      'aucune séance',
      (p: Programme) => {
        p.seances = [];
      },
    ],
    [
      'séance sans exercice',
      (p: Programme) => {
        p.seances[0]!.items = [];
      },
    ],
    [
      'exercice inconnu',
      (p: Programme) => {
        p.seances[0]!.items[0]!.exerciseId = 'nexiste_pas';
      },
    ],
    [
      'repsMin > repsMax',
      (p: Programme) => {
        p.seances[0]!.items[0]!.repsMin = 20;
      },
    ],
    [
      'trop de séries',
      (p: Programme) => {
        p.seances[0]!.items[0]!.series = 99;
      },
    ],
    [
      'repos négatif',
      (p: Programme) => {
        p.seances[0]!.items[0]!.reposS = -5;
      },
    ],
    [
      'jours incohérents',
      (p: Programme) => {
        p.joursMin = 5;
        p.joursMax = 3;
      },
    ],
    [
      'aucun objectif',
      (p: Programme) => {
        p.objectifs = [];
      },
    ],
  ])('refuse : %s', (_nom, abimer) => {
    const p = base();
    abimer(p);
    expect(() => validerProgramme(p, CATALOGUE_SEED)).toThrow();
  });
});
