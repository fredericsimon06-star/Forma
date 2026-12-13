import { describe, it, expect } from 'vitest';
import { genererProgrammeAvecExercices, type Catalogue } from '../programmes';
import type { Disponibilite, Exercise } from '../types';
import catalogueData from '../../data/seed/exercices.json';

// Convertir le catalogue JSON en type Catalogue
const catalogue: Catalogue = Object.fromEntries(
  catalogueData.map((e: Record<string, unknown>) => [e.id as string, e]),
) as unknown as Catalogue;

// Helper pour créer un Disponibilite
function materiel(...equipments: ('poids_du_corps' | 'halteres' | 'elastique' | 'barre' | 'machine' | 'lest')[]): Disponibilite {
  return { materiel: equipments };
}

describe('genererProgrammeAvecExercices', () => {
  it('génère un programme avec exercices pour un objectif donné', () => {
    const programme = genererProgrammeAvecExercices(
      'prise_de_muscle',
      'debutant',
      3,
      materiel('poids_du_corps'),
      catalogue,
    );

    // Vérifier que le programme est valide
    expect(programme).toBeDefined();
    expect(programme.nom).toBeTruthy();
    expect(programme.objectifs).toContain('prise_de_muscle');
    expect(programme.niveaux).toContain('debutant');
    expect(programme.joursMin).toBe(3);
    expect(programme.joursMax).toBe(3);

    // Vérifier qu'il y a des séances
    expect(programme.seances.length).toBeGreaterThanOrEqual(1);

    // Vérifier que chaque séance a au moins un exercice
    programme.seances.forEach((seance) => {
      expect(seance.items.length).toBeGreaterThanOrEqual(1);
    });

    // Vérifier que les exercices existent dans le catalogue
    programme.seances.forEach((seance) => {
      seance.items.forEach((item) => {
        expect(catalogue[item.exerciseId]).toBeDefined();
        expect(item.series).toBeGreaterThanOrEqual(1);
        expect(item.repsMin).toBeGreaterThanOrEqual(1);
        expect(item.repsMax).toBeGreaterThanOrEqual(item.repsMin);
      });
    });
  });

  it('génère un programme compatible avec le matériel disponible', () => {
    const programme = genererProgrammeAvecExercices(
      'seche',
      'intermediaire',
      4,
      materiel('poids_du_corps'),
      catalogue,
    );

    // Vérifier que tous les exercices sont compatibles
    programme.seances.forEach((seance) => {
      seance.items.forEach((item) => {
        const ex = catalogue[item.exerciseId];
        expect(ex!).not.toBeUndefined();
        expect(ex!.equipment).toBe('poids_du_corps');
      });
    });
  });

  it('génère des séances avec le bon nombre de jours', () => {
    const programme3jours = genererProgrammeAvecExercices(
      'force',
      'confirme',
      3,
      materiel('poids_du_corps', 'halteres'),
      catalogue,
    );
    expect(programme3jours.seances.length).toBe(3);

    const programme4jours = genererProgrammeAvecExercices(
      'force',
      'confirme',
      4,
      materiel('poids_du_corps', 'halteres'),
      catalogue,
    );
    expect(programme4jours.seances.length).toBe(4);
  });

  it('génère un programme pour remise_en_forme avec exercices accessibles', () => {
    const programme = genererProgrammeAvecExercices(
      'remise_en_forme',
      'debutant',
      2,
      materiel('poids_du_corps'),
      catalogue,
    );

    expect(programme.objectifs).toContain('remise_en_forme');
    expect(programme.seances.length).toBe(2);

    // Les exercices de remise en forme devraient inclure du cardio/conditioning
    const tousLesExercices = programme.seances.flatMap((s) => s.items.map((i) => catalogue[i.exerciseId]));
    expect(tousLesExercices.length).toBeGreaterThan(0);
  });

  it('génère un programme avec exercices de différents types', () => {
    const programme = genererProgrammeAvecExercices(
      'prise_de_muscle',
      'intermediaire',
      3,
      materiel('poids_du_corps', 'halteres'),
      catalogue,
    );

    const tousLesExercices = programme.seances.flatMap((s) => s.items.map((i) => catalogue[i.exerciseId])).filter((e): e is Exercise => e !== undefined);

    // Vérifier qu'on a des exercices de différents mouvements
    const mouvements = new Set(tousLesExercices.map((e) => e.mouvement));
    expect(mouvements.size).toBeGreaterThan(1);
  });

  it('produit un programme qui passerait la validation zod', async () => {
    const { validerProgramme } = await import('../programmes');

    const programme = genererProgrammeAvecExercices(
      'prise_de_muscle',
      'debutant',
      3,
      materiel('poids_du_corps', 'halteres'),
      catalogue,
    );

    // Ne pas lever d'erreur signifie que le programme est valide
    expect(() => validerProgramme(programme as unknown as any, catalogue)).not.toThrow();
  });
});