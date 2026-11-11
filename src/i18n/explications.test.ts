import { adapterSeance, type Explication } from '@/domain/adaptation';
import { CATALOGUE, MAINTENANT, NAISSANCE, SEANCE_MIXTE, profilDe } from '@/domain/fixtures';
import { libelleExplication } from './explications';

const nom = (id: string) => CATALOGUE[id]?.nom ?? id;

const TOUTES: Explication[] = [
  { code: 'reglage_manuel', reglage: 'plus_doux' },
  { code: 'assouplissement_ressenti' },
  { code: 'series_plafonnees' },
  { code: 'echauffement_allonge', minutes: 10 },
  { code: 'mobilite', zones: ['epaules', 'hanches', 'chevilles'] },
  { code: 'repos_plus', secondes: 30 },
  { code: 'volume_reduit', pourcent: 11 },
  { code: 'variante_confort', exerciseId: 'developpe_neutre' },
  { code: 'variante_sans_impact', exerciseId: 'squat_chaise' },
  { code: 'variante_zone_gene', zone: 'genoux', exerciseId: 'squat_chaise' },
  { code: 'sans_alternative', exerciseId: 'squat_saute' },
  { code: 'equilibre_ajoute', exerciseId: 'equilibre_unipodal' },
  { code: 'seance_raccourcie', exercices: 2 },
  { code: 'recuperation', heures: 48 },
  { code: 'conseil_professionnel', zone: 'dos' },
];

describe('libelleExplication', () => {
  it.each(TOUTES.map((e) => [e.code, e] as const))('%s : texte français non vide', (_code, e) => {
    const t = libelleExplication(e, nom);
    expect(t.length).toBeGreaterThan(5);
    expect(t).not.toMatch(/undefined|\[object|_/);
  });

  it('formule les exemples de la spec', () => {
    expect(libelleExplication({ code: 'echauffement_allonge', minutes: 10 })).toBe(
      'Échauffement allongé (10 min)',
    );
    expect(libelleExplication({ code: 'repos_plus', secondes: 30 })).toBe('Repos +30 s');
    expect(libelleExplication({ code: 'variante_sans_impact', exerciseId: 'squat_chaise' }, nom)).toBe(
      'Variante sans impact : squat chaise',
    );
    expect(libelleExplication({ code: 'volume_reduit', pourcent: 22 })).toBe('Volume −22 %');
  });
  it('liste les zones de mobilité et accorde le pluriel', () => {
    expect(libelleExplication({ code: 'mobilite', zones: ['epaules', 'hanches', 'chevilles'] })).toBe(
      'Mobilité : épaules, hanches, chevilles',
    );
    expect(libelleExplication({ code: 'seance_raccourcie', exercices: 1 })).toContain(
      '1 exercice accessoire en moins',
    );
    expect(libelleExplication({ code: 'seance_raccourcie', exercices: 3 })).toContain(
      '3 exercices accessoires en moins',
    );
  });
  it('le conseil santé reste une suggestion de confort, pas un avis médical', () => {
    expect(libelleExplication({ code: 'conseil_professionnel', zone: 'dos' })).toContain(
      'pas un avis médical',
    );
  });
  it('affiche toutes les explications d’une séance réelle à 50 ans', () => {
    const a = adapterSeance(profilDe(NAISSANCE[50]), SEANCE_MIXTE, CATALOGUE, { now: MAINTENANT });
    const textes = a.explications.map((e) => libelleExplication(e, nom));
    expect(textes).toHaveLength(a.explications.length);
    expect(textes[0]).toBe('Échauffement allongé (10 min)');
    expect(textes).toContain('Repos +30 s');
  });
});
