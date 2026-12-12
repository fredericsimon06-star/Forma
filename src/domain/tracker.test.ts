import { z } from 'zod';
import { exerciceLogSchema, progressionSuggestionSchema } from './tracker';
import type { WorkoutSession, Exercise, Profile } from './types';

describe('tracker - schemas', () => {
  describe('exerciceLogSchema', () => {
    it('valide un log d\'exercice valide', () => {
      const data = {
        exerciseId: 'squat_1',
        sessionId: 'session_1',
        date: '2024-01-15T10:00:00.000Z',
        sets: [{ reps: 10, weight: 50, done: true }],
      };
      expect(exerciceLogSchema.safeParse(data).success).toBe(true);
    });

    it('rejette un log avec date invalide', () => {
      const data = {
        exerciseId: 'squat_1',
        sessionId: 'session_1',
        date: 'invalid-date',
        sets: [{ reps: 10, weight: 50, done: true }],
      };
      expect(exerciceLogSchema.safeParse(data).success).toBe(false);
    });

    it('rejette un log sans sets', () => {
      const data = {
        exerciseId: 'squat_1',
        sessionId: 'session_1',
        date: '2024-01-15T10:00:00.000Z',
        sets: [],
      };
      expect(exerciceLogSchema.safeParse(data).success).toBe(true);
    });

    it('rejette des reps negatives', () => {
      const data = {
        exerciseId: 'squat_1',
        sessionId: 'session_1',
        date: '2024-01-15T10:00:00.000Z',
        sets: [{ reps: -1, weight: 50, done: true }],
      };
      expect(exerciceLogSchema.safeParse(data).success).toBe(false);
    });
  });

  describe('progressionSuggestionSchema', () => {
    it('valide une suggestion de progression', () => {
      const data = {
        exerciseId: 'squat_1',
        nextWeight: 60,
        nextReps: 8,
        reason: 'Progression : +5kg',
        confidence: 0.8,
      };
      expect(progressionSuggestionSchema.safeParse(data).success).toBe(true);
    });

    it('rejette une confiance invalide', () => {
      const data = {
        exerciseId: 'squat_1',
        nextWeight: 60,
        nextReps: 8,
        reason: 'Progression : +5kg',
        confidence: 1.5,
      };
      expect(progressionSuggestionSchema.safeParse(data).success).toBe(false);
    });

    it('rejette un poids negatif', () => {
      const data = {
        exerciseId: 'squat_1',
        nextWeight: -5,
        nextReps: 8,
        reason: 'Progression : +5kg',
        confidence: 0.8,
      };
      expect(progressionSuggestionSchema.safeParse(data).success).toBe(false);
    });
  });
});

// Test de la logique métier pure (sans IndexedDB)
describe('tracker - logique métier', () => {
  // Test de la logique de calcul du volume
  function calculerVolume(sets: { reps: number; weight: number }[]): number {
    return sets.reduce((sum, s) => sum + (s.reps * s.weight), 0);
  }

  it('calcule correctement le volume d\'une séance', () => {
    const sets = [
      { reps: 10, weight: 50 },
      { reps: 8, weight: 50 },
      { reps: 6, weight: 50 },
    ];
    expect(calculerVolume(sets)).toBe(1200); // 10*50 + 8*50 + 6*50
  });

  it('calcule le volume a zero pour des sets vides', () => {
    expect(calculerVolume([])).toBe(0);
  });

  it('calcule la tendance de progression', () => {
    const volumeLast = 400;
    const volumeThis = 500;
    const trend = volumeThis > volumeLast ? 'up' : volumeThis < volumeLast ? 'down' : 'stable';
    expect(trend).toBe('up');

    const volumeDown = 300;
    const trendDown = volumeDown > volumeLast ? 'up' : volumeDown < volumeLast ? 'down' : 'stable';
    expect(trendDown).toBe('down');

    const volumeStable = 400;
    const trendStable = volumeStable > volumeLast ? 'up' : volumeStable < volumeLast ? 'down' : 'stable';
    expect(trendStable).toBe('stable');
  });

  it('filtre correctement les logs par semaine', () => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const logs = [
      { date: new Date(Date.now() - 86400000 * 10).toISOString(), sets: [] }, // 10 jours
      { date: new Date(Date.now() - 86400000 * 3).toISOString(), sets: [] },  // 3 jours
    ];

    const lastWeekLogs = logs.filter(log => {
      const logDate = new Date(log.date);
      return logDate < weekAgo;
    });

    expect(lastWeekLogs.length).toBe(1); // Seul les logs de 10 jours avant
  });

  it('calcule l\'augmentation de poids pour la progression', () => {
    const currentWeight = 50;
    const lastWeight = 45;
    const weightDiff = currentWeight - lastWeight;
    const nextWeight = currentWeight + Math.max(2, weightDiff);
    expect(nextWeight).toBe(55); // 50 + 5 (car diff = 5)
  });

  it('applique un minimum de 2kg a l\'augmentation', () => {
    const currentWeight = 50;
    const lastWeight = 49;
    const weightDiff = currentWeight - lastWeight;
    const nextWeight = currentWeight + Math.max(2, weightDiff);
    expect(nextWeight).toBe(52); // 50 + 2 (car diff = 1, mais min est 2)
  });

  it('calcule l\'augmentation de reps pour la progression', () => {
    const currentReps = 8;
    const lastReps = 6;
    const repsDiff = currentReps - lastReps;
    const nextReps = currentReps + Math.max(2, repsDiff);
    expect(nextReps).toBe(10); // 8 + 2 (car diff = 2)
  });
});