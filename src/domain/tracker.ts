// Tracker intelligent pour la progression des exercices
// Suit les performances, suggère les charges suivantes et détecte les stagnations

import { z } from 'zod';
import type { Exercise, WorkoutSession, Profile } from './types';
import { Dexie } from 'dexie';

export const exerciceLogSchema = z.object({
  exerciseId: z.string(),
  sessionId: z.string(),
  date: z.string().datetime(),
  sets: z.array(
    z.object({
      reps: z.number().int().min(0),
      weight: z.number().int().min(0),
      done: z.boolean().optional(),
    })
  ),
  notes: z.string().optional(),
});

export type ExerciceLog = z.infer<typeof exerciceLogSchema>;

// Base de données locale pour le suivi
export class TrackerDB extends Dexie {
  exercices: Dexie.Table<ExerciceLog, [string, string]>;
  constructor() {
    super('forma-tracker');
    this.version(1).stores({
      exercices: '[exerciseId+sessionId], exerciseId, sessionId, date'
    });
    this.exercices = this.table('exercices');
  }
}

export const progressionSuggestionSchema = z.object({
  exerciseId: z.string(),
  nextWeight: z.number().int().min(0),
  nextReps: z.number().int().min(1),
  reason: z.string(),
  confidence: z.number().min(0).max(1),
});

export type ProgressionSuggestion = z.infer<typeof progressionSuggestionSchema>;

// Fonction principale : analyser la séance et générer des suggestions
export async function analyserSeance(session: WorkoutSession, _profile: Profile, catalogue: Record<string, Exercise>): Promise<{
  completedExercises: string[];
  progressionSuggestions: ProgressionSuggestion[];
  stagnationAlert: string | null;
}> {
  const db = new TrackerDB();
  const completed: string[] = [];
  const suggestions: ProgressionSuggestion[] = [];
  let stagnationAlert: string | null = null;

  // Récupérer l'historique pour les exercices de cette séance
  const history = await db.exercices
    .where('exerciseId')
    .anyOf(session.items.map(i => i.exerciseId))
    .sortBy('date');

  // Détecter l'exercice actif (première série non terminée)
  const activeItem = session.items.find((i) => i.sets.some((s) => !s.done));
  if (activeItem) {
    const exercise = catalogue[activeItem.exerciseId];
    if (exercise) {
      // Calculer la progression basée sur les séries précédentes
      const exerciseHistory = history.filter(h => h.exerciseId === activeItem.exerciseId);
      if (exerciseHistory.length > 0) {
        const lastLog = exerciseHistory[exerciseHistory.length - 1];
        if (lastLog) {
          const lastWeight = lastLog.sets.reduce((max, s) => Math.max(max, s.weight), 0);
          const lastReps = lastLog.sets.reduce((min, s) => Math.min(min, s.reps), 999);
          const currentWeight = activeItem.sets.reduce((max, s) => Math.max(max, s.chargeKg || 0), 0);
          const currentReps = activeItem.sets.reduce((min, s) => Math.min(min, s.reps || 999), 999);

          if (currentWeight === lastWeight && currentReps <= lastReps) {
            stagnationAlert = `Stagnation détectée pour ${exercise.nom}. Envisagez d'augmenter les répétitions ou d'ajouter 2-5kg.`;
          } else {
            const weightDiff = currentWeight - lastWeight;
            const repsDiff = currentReps - lastReps;
            if (weightDiff > 0) {
              suggestions.push({
                exerciseId: exercise.id,
                nextWeight: currentWeight + Math.max(2, weightDiff),
                nextReps: currentReps,
                reason: `Progression : +${weightDiff}kg`,
                confidence: 0.8,
              });
            } else if (repsDiff > 0) {
              suggestions.push({
                exerciseId: exercise.id,
                nextWeight: currentWeight,
                nextReps: currentReps + Math.max(2, repsDiff),
                reason: `Progression : +${repsDiff} répétitions`,
                confidence: 0.7,
              });
            }
          }
        }
      }
    }
  }

  // Log les séries terminées
  for (const item of session.items) {
    for (const set of item.sets) {
      if (set.done) {
        completed.push(item.exerciseId);
        await db.exercices.add({
          exerciseId: item.exerciseId,
          sessionId: session.id,
          date: new Date().toISOString(),
          sets: [{ reps: set.reps || 0, weight: set.chargeKg || 0, done: true }],
        });
        break; // On log une seule fois par exercice par session
      }
    }
  }

  return { completedExercises: completed, progressionSuggestions: suggestions, stagnationAlert };
}

// Enregistrer la séance terminée
export async function enregistrerSeance(session: WorkoutSession): Promise<void> {
  const db = new TrackerDB();
  for (const item of session.items) {
    // Prendre la dernière série terminée (ou la première si aucune terminée)
    const lastSet = item.sets[item.sets.length - 1] || item.sets[0];
    if (lastSet) {
      await db.exercices.add({
        exerciseId: item.exerciseId,
        sessionId: session.id,
        date: new Date().toISOString(),
        sets: [{ reps: lastSet.reps || 0, weight: lastSet.chargeKg || 0, done: lastSet.done || false }],
      });
    }
  }
}

// Calculer la progression hebdomadaire
export async function calculerProgressionHebdomadaire(exerciseId: string): Promise<{ volume: number; lastWeek: number; trend: 'up' | 'down' | 'stable' }> {
  const db = new TrackerDB();
  const logs = await db.exercices
    .where('exerciseId')
    .equals(exerciseId)
    .sortBy('date');

  if (logs.length < 2) {
    return { volume: 0, lastWeek: 0, trend: 'stable' };
  }

  // Grouper par semaine (7 jours)
  const thisWeek = logs[logs.length - 1];
  const volumeThis = thisWeek
    ? thisWeek.sets.reduce((sum, s) => sum + (s.reps * s.weight), 0)
    : 0;

  // Trouver le volume de la semaine précédente (7 jours avant)
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const lastWeekLogs = logs.filter(log => {
    const logDate = new Date(log.date);
    return logDate < weekAgo;
  });

  const lastWeek = lastWeekLogs[lastWeekLogs.length - 1];
  const volumeLast = lastWeek
    ? lastWeek.sets.reduce((sum, s) => sum + (s.reps * s.weight), 0)
    : 0;

  return {
    volume: volumeThis,
    lastWeek: volumeLast,
    trend: volumeThis > volumeLast ? 'up' : volumeThis < volumeLast ? 'down' : 'stable',
  };
}

// Interface utilisateur : afficher les suggestions
export async function obtenirSuggestions(_profile: Profile, catalogue: Record<string, Exercise>): Promise<ProgressionSuggestion[]> {
  const db = new TrackerDB();
  const today = new Date().toISOString().split('T')[0];
  const recentLogs = await db.exercices
    .where('date')
    .aboveOrEqual(today)
    .sortBy('date');

  if (recentLogs.length === 0) return [];

  // Pour simplifier, retourner les suggestions de la dernière séance
  const lastLog = recentLogs[recentLogs.length - 1];
  if (!lastLog) return [];

  const exercise = catalogue[lastLog.exerciseId];
  if (!exercise) return [];

  return [{
    exerciseId: exercise.id,
    nextWeight: 2,
    nextReps: 8,
    reason: 'Progression suggérée',
    confidence: 0.6,
  }];
}