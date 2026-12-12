import { adapterSeance } from '@/domain/adaptation';
import { CONFIG } from '@/domain/config';
import { profilDe, MAINTENANT, NAISSANCE } from '@/domain/fixtures';
import { MOUVEMENTS, MUSCLES } from '@/domain/exercices';
import { materielRequis, dureeSeanceMin } from '@/domain/programmes';
import type { ProgrammeId } from '@/domain/onboarding';
import { CATALOGUE_SEED, EXERCICES_SEED, PROGRAMMES_SEED } from './index';

const ex = (id: string) => CATALOGUE_SEED[id]!;

describe('seed des exercices', () => {
  it('contient au moins 60 exercices aux identifiants uniques', () => {
    expect(EXERCICES_SEED.length).toBeGreaterThanOrEqual(60);
    expect(new Set(EXERCICES_SEED.map((e) => e.id)).size).toBe(EXERCICES_SEED.length);
  });
  it.each(EXERCICES_SEED.map((e) => [e.id, e] as const))('%s : fiche complète', (_id, e) => {
    expect(e.consignes.length).toBeGreaterThanOrEqual(3);
    expect(e.consignes.length).toBeLessThanOrEqual(5);
    expect(e.erreurs.length).toBeGreaterThanOrEqual(2);
    expect(e.muscles.length).toBeGreaterThan(0);
  });
  it('n’invente aucun lien vidéo', () => {
    expect(EXERCICES_SEED.filter((e) => e.videoUrl !== undefined)).toEqual([]);
  });
  it('toutes les variantes pointent vers un exercice existant', () => {
    for (const e of EXERCICES_SEED) {
      for (const ids of Object.values(e.variantes))
        for (const id of ids ?? []) expect(CATALOGUE_SEED[id], `${e.id} → ${id}`).toBeDefined();
    }
  });
  it('chaque exercice à impact élevé propose une variante sans impact', () => {
    for (const e of EXERCICES_SEED.filter((x) => x.impact === 'eleve'))
      expect(e.variantes.sansImpact?.length, e.id).toBeGreaterThan(0);
  });
  it('chaque variante sans impact est bien à faible impact', () => {
    for (const e of EXERCICES_SEED)
      for (const id of e.variantes.sansImpact ?? []) expect(ex(id).impact, `${e.id} → ${id}`).toBe('faible');
  });
  it('chaque mouvement a une version poids du corps sans accessoire (remplacement inter-matériel)', () => {
    for (const m of MOUVEMENTS) {
      expect(
        EXERCICES_SEED.some(
          (e) => e.mouvement === m && e.equipment === 'poids_du_corps' && !e.accessoires?.length,
        ),
        m,
      ).toBe(true);
    }
  });
  it('couvre tous les muscles et mouvements déclarés', () => {
    for (const m of MUSCLES)
      expect(
        EXERCICES_SEED.some((e) => e.muscles.includes(m)),
        m,
      ).toBe(true);
    for (const m of MOUVEMENTS)
      expect(
        EXERCICES_SEED.some((e) => e.mouvement === m),
        m,
      ).toBe(true);
  });
  it('mode de charge cohérent avec le matériel', () => {
    for (const e of EXERCICES_SEED) {
      if (e.loadMode === 'lest_ajoute') expect(e.equipment, e.id).toBe('lest');
      if (e.loadMode === 'charge_par_main') expect(e.equipment, e.id).toBe('halteres');
      if (e.equipment === 'poids_du_corps') expect(['reps_seules', 'duree'], e.id).toContain(e.loadMode);
    }
  });
});

describe('seed des programmes', () => {
  it('propose les 10 programmes de la bibliothèque', () => {
    expect(PROGRAMMES_SEED.map((p) => p.id).sort()).toEqual(
      [
        'debutant_2j',
        'fessiers_abdos',
        'full_body_3j',
        'haut_du_corps_domicile',
        'ppl_5_6j',
        'seche_3j',
        'upper_lower_4j',
        'glutes_focus',
        'body_sculpt_femme',
        'post_partum',
      ].sort(),
    );
  });
  it('couvre tous les programmes recommandés par l’onboarding', () => {
    const recommandes: ProgrammeId[] = [
      'debutant_2j',
      'full_body_3j',
      'upper_lower_4j',
      'ppl_5_6j',
      'seche_3j',
      'haut_du_corps_domicile',
      'glutes_focus',
      'body_sculpt_femme',
      'post_partum',
    ];
    for (const id of recommandes)
      expect(
        PROGRAMMES_SEED.some((p) => p.id === id),
        id,
      ).toBe(true);
  });
  it.each(PROGRAMMES_SEED.map((p) => [p.id, p] as const))('%s : programme mixte et cohérent', (_id, p) => {
    // Post-partum utilise principalement poids du corps et élastique
    if (p.id === 'post_partum') {
      for (const s of p.seances) {
        const ids = s.items.map((i) => i.exerciseId);
        expect(new Set(ids).size, `${s.id} : doublon`).toBe(ids.length);
        expect(ids.length).toBeLessThanOrEqual(8);
        const d = dureeSeanceMin(s, CATALOGUE_SEED);
        expect(d, `${s.id} : ${d} min`).toBeGreaterThanOrEqual(15);
        expect(d, `${s.id} : ${d} min`).toBeLessThanOrEqual(60);
        for (const i of s.items) {
          expect(i.repsMin).toBeLessThanOrEqual(i.repsMax);
          if (ex(i.exerciseId).loadMode === 'duree')
            expect(i.repsMin, `${i.exerciseId} en secondes`).toBeGreaterThanOrEqual(15);
        }
      }
      return;
    }
    const equip = new Set(p.seances.flatMap((s) => s.items.map((i) => ex(i.exerciseId).equipment)));
    expect(equip.size, 'au moins deux types de matériel').toBeGreaterThanOrEqual(2);
    for (const s of p.seances) {
      const ids = s.items.map((i) => i.exerciseId);
      expect(new Set(ids).size, `${s.id} : doublon`).toBe(ids.length);
      expect(ids.length).toBeLessThanOrEqual(8);
      const d = dureeSeanceMin(s, CATALOGUE_SEED);
      expect(d, `${s.id} : ${d} min`).toBeGreaterThanOrEqual(20);
      expect(d, `${s.id} : ${d} min`).toBeLessThanOrEqual(80);
      for (const i of s.items) {
        expect(i.repsMin).toBeLessThanOrEqual(i.repsMax);
        if (ex(i.exerciseId).loadMode === 'duree')
          expect(i.repsMin, `${i.exerciseId} en secondes`).toBeGreaterThanOrEqual(15);
      }
    }
    if (p.niveaux.length === 1 && p.niveaux[0] === 'debutant') {
      for (const s of p.seances)
        for (const i of s.items)
          expect(i.series, `${s.id}/${i.exerciseId}`).toBeLessThanOrEqual(CONFIG.niveaux.debutant.seriesMax);
    }
  });
  it('Full Body A/B/C alterne poids du corps et haltères dans chaque séance', () => {
    const p = PROGRAMMES_SEED.find((x) => x.id === 'full_body_3j')!;
    expect(p.seances.map((s) => s.id)).toEqual(['A', 'B', 'C']);
    for (const s of p.seances) {
      const equip = s.items.map((i) => ex(i.exerciseId).equipment);
      expect(equip).toContain('poids_du_corps');
      expect(equip).toContain('halteres');
    }
  });
  it('« Haut du corps à domicile » ne demande que poids du corps et élastique', () => {
    const p = PROGRAMMES_SEED.find((x) => x.id === 'haut_du_corps_domicile')!;
    expect(materielRequis(p, CATALOGUE_SEED)).toEqual({
      materiel: ['poids_du_corps', 'elastique'],
      accessoires: [],
    });
  });
  it('« glutes_focus » utilise haltères et élastique', () => {
    const p = PROGRAMMES_SEED.find((x) => x.id === 'glutes_focus')!;
    expect(materielRequis(p, CATALOGUE_SEED).materiel).toEqual(
      expect.arrayContaining(['poids_du_corps', 'elastique', 'halteres']),
    );
  });
  it('chaque exercice d’un programme a une alternative poids du corps (bouton « pas de matériel »)', () => {
    for (const p of PROGRAMMES_SEED) {
      for (const s of p.seances)
        for (const i of s.items) {
          const e = ex(i.exerciseId);
          const alt = EXERCICES_SEED.some(
            (x) => x.mouvement === e.mouvement && x.equipment === 'poids_du_corps' && !x.accessoires?.length,
          );
          expect(alt, `${p.id}/${i.exerciseId}`).toBe(true);
        }
    }
  });
  it('chaque séance s’adapte à 30, 50 et 65 ans, et reste sous 45 min à 65 ans', () => {
    for (const p of PROGRAMMES_SEED) {
      for (const s of p.seances) {
        for (const age of [30, 50, 65] as const) {
          const profil = profilDe(NAISSANCE[age], { accessoires: ['banc', 'barre_traction'] });
          const a = adapterSeance(profil, s.items, CATALOGUE_SEED, { now: MAINTENANT });
          expect(a.items.length, `${p.id}/${s.id}/${age}`).toBeGreaterThanOrEqual(3);
          if (age === 65) expect(a.dureeEstimeeMin, `${p.id}/${s.id}`).toBeLessThanOrEqual(45);
          if (age >= 50)
            for (const i of a.items)
              expect(ex(i.exerciseId).impact, `${p.id}/${s.id}/${i.exerciseId}`).toBe('faible');
        }
      }
    }
  });
});
