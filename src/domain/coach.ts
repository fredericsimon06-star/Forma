// Coach IA local pour les conseils de récupération et d'adaptation
// Utilise l'historique des séances pour proposer des ajustements intelligents

import { z } from 'zod';
import type { WorkoutSession, Exercise, Profile } from './types';
import { TrackerDB, calculerProgressionHebdomadaire } from './tracker';

export const coachAdviceSchema = z.object({
  sessionId: z.string(),
  advice: z.string(),
  type: z.enum(['recovery', 'adaptation', 'nutrition', 'motivation']),
  priority: z.enum(['low', 'medium', 'high']),
  applicableUntil: z.string().datetime().optional(),
});

export type CoachAdvice = z.infer<typeof coachAdviceSchema>;

// Analyser la fatigue et proposer la récupération
async function analyserFatigue(session: WorkoutSession, _profile: Profile, catalogue: Record<string, Exercise>): Promise<{ fatigueScore: number; recoveryNeeded: number }> {
  const db = new TrackerDB();
  const lastSessions = await db.exercices
    .where('sessionId')
    .notEqual(session.id)
    .sortBy('date');

  // Prendre les 5 dernières sessions
  const recentSessions = lastSessions.slice(-5);

  if (recentSessions.length === 0) return { fatigueScore: 0, recoveryNeeded: 0 };

  const totalVolume = recentSessions.reduce((sum, log) => {
    const exercise = catalogue[log.exerciseId];
    if (!exercise) return sum;
    return sum + log.sets.reduce((s, set) => s + (set.reps * (set.weight || 0)), 0);
  }, 0);

  const avgVolume = totalVolume / recentSessions.length;
  const sessionVolume = session.items.reduce((s, item) => {
    return s + item.sets.reduce((sum, set) => sum + (set.reps || 0) * (set.chargeKg || 0), 0);
  }, 0);

  const fatigueScore = Math.min(100, (sessionVolume / avgVolume) * 50);
  const recoveryNeeded = Math.ceil(fatigueScore / 20);

  return { fatigueScore, recoveryNeeded };
}

// Calculer la série de séances consécutives
async function calculerSerieSeances(): Promise<number> {
  const db = new TrackerDB();
  const today = new Date().toISOString().split('T')[0];
  const sixDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const logs = await db.exercices
    .where('date')
    .between(sixDaysAgo, today, true, true)
    .sortBy('date');

  if (logs.length === 0) return 0;

  let streak = 1;
  const lastLog = logs[logs.length - 1];
  if (!lastLog) return 0;
  let prevDate = new Date(lastLog.date);
  for (let i = logs.length - 2; i >= 0; i--) {
    const log = logs[i];
    if (!log) break;
    const logDate = new Date(log.date);
    const diff = prevDate.getTime() - logDate.getTime();
    if (diff === 86400000) { // 1 jour
      streak++;
      prevDate = logDate;
    } else {
      break;
    }
  }

  return streak;
}

// Générer des conseils personnalisés
export async function genererConseils(session: WorkoutSession, profile: Profile, catalogue: Record<string, Exercise>): Promise<CoachAdvice[]> {
  const conseils: CoachAdvice[] = [];
  const { fatigueScore } = await analyserFatigue(session, profile, catalogue);

  // Conseil de récupération si fatigue élevée
  if (fatigueScore > 70) {
    conseils.push({
      sessionId: session.id,
      advice: "Votre séance était intense. Prenez 48h de récupération avant la prochaine séance similaire. Essayez la marche légère ou des étirements doux.",
      type: 'recovery',
      priority: 'high',
      applicableUntil: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    });
  }

  // Adaptation basée sur la progression - utiliser le premier exercice de la session
  const firstExerciseId = session.items[0]?.exerciseId;
  if (firstExerciseId) {
    const progression = await calculerProgressionHebdomadaire(firstExerciseId);
    if (progression.trend === 'down') {
      conseils.push({
        sessionId: session.id,
        advice: "Votre volume a diminué cette semaine. Peut-être un deload ou une récupération active est recommandé. Essayez de réduire l'intensité de 20% pendant 2-3 jours.",
        type: 'adaptation',
        priority: 'medium',
      });
    }
  }

  // Nutrition post-entraînement
  const totalSets = session.items.reduce((sum, item) => sum + item.sets.length, 0);
  const proteinNeeded = Math.ceil(totalSets * 0.25);
  conseils.push({
      sessionId: session.id,
      advice: `Après cette séance, visez ${proteinNeeded}g de protéines dans les 2 heures pour optimiser la récupération.`,
      type: 'nutrition',
      priority: 'low',
  });

  // Motivation
  const streak = await calculerSerieSeances();
  if (streak >= 7) {
    conseils.push({
      sessionId: session.id,
      advice: "Vous avez fait 7 jours d'entraînement consécutifs ! C'est excellent. Prenez une journée de repos actif demain pour récupérer.",
      type: 'motivation',
      priority: 'low',
    });
  }

  return conseils;
}

// Intégrer les conseils dans l'interface utilisateur
export async function afficherConseilsDansSeance(sessionId: string, profile: Profile, catalogue: Record<string, Exercise>): Promise<CoachAdvice[]> {
  const db = new TrackerDB();
  const sessionLogs = await db.exercices
    .where('sessionId')
    .equals(sessionId)
    .sortBy('date');

  if (sessionLogs.length === 0) return [];

  // Reconstituer une session à partir des logs (uniquement un log par exercice)
  const exerciseLogs = new Map<string, (typeof sessionLogs)[0]>();
  for (const log of sessionLogs) {
    if (!exerciseLogs.has(log.exerciseId)) {
      exerciseLogs.set(log.exerciseId, log);
    }
  }

  const firstLog = sessionLogs[0]!; // Existe car length > 0

  const reconstructedSession: WorkoutSession = {
    id: sessionId,
    date: firstLog.date,
    items: Array.from(exerciseLogs.values()).map(log => ({
      exerciseId: log.exerciseId,
      sets: log.sets.map(s => ({
        reps: s.reps,
        chargeKg: s.weight,
        done: s.done ?? false
      })),
    })),
    finished: true,
  };

  return genererConseils(reconstructedSession, profile, catalogue);
}