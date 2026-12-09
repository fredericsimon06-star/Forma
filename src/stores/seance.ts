import { create } from 'zustand';
import type { SessionTemplateItem, SetLog, WorkoutSession } from '@/domain/types';
import { sessionRepository, type SessionRepository } from '@/data/sessions';
import { dateAujourdhui } from './programmeActif';

interface SeanceEnCoursState {
  actif: boolean;
  sessionId?: string;
  templateId?: string;
  items: { exerciseId: string; sets: SetLog[]; note?: string }[];
  templateItems: SessionTemplateItem[];

  demarrerSeance: (templateId: string, itemsTemplate: SessionTemplateItem[]) => void;
  mettreAJourSet: (exerciseIndex: number, setIndex: number, patch: Partial<SetLog>) => void;
  ajouterSerie: (exerciseIndex: number) => void;
  supprimerSerie: (exerciseIndex: number, setIndex: number) => void;
  remplacerExercice: (exerciseIndex: number, nouvelId: string) => void;
  terminerSeance: (repo?: SessionRepository) => Promise<void>;
  annulerSeance: () => void;
}

export const useSeanceEnCours = create<SeanceEnCoursState>((set, get) => ({
  actif: false,
  items: [],
  templateItems: [],

  demarrerSeance: (templateId, templateItems) => {
    const sessionId = `session_${Date.now()}`;
    const items = templateItems.map((item) => ({
      exerciseId: item.exerciseId,
      sets: Array.from({ length: item.series }, () => ({
        reps: item.repsMax,
        chargeKg: 0,
        done: false,
      })),
    }));
    set({
      actif: true,
      sessionId,
      templateId,
      templateItems,
      items,
    });
  },

  mettreAJourSet: (exerciseIndex, setIndex, patch) => {
    set((state) => {
      const nouveauxItems = [...state.items];
      const cible = nouveauxItems[exerciseIndex];
      if (!cible) return state;
      const sets = [...cible.sets];
      sets[setIndex] = { ...sets[setIndex]!, ...patch };
      nouveauxItems[exerciseIndex] = { ...cible, sets };
      return { items: nouveauxItems };
    });
  },

  ajouterSerie: (exerciseIndex) => {
    set((state) => {
      const nouveauxItems = [...state.items];
      const cible = nouveauxItems[exerciseIndex];
      if (!cible) return state;
      const dernierSet = cible.sets[cible.sets.length - 1] || { reps: 10, chargeKg: 0, done: false };
      nouveauxItems[exerciseIndex] = {
        ...cible,
        sets: [...cible.sets, { reps: dernierSet.reps, chargeKg: dernierSet.chargeKg, done: false }],
      };
      return { items: nouveauxItems };
    });
  },

  supprimerSerie: (exerciseIndex, setIndex) => {
    set((state) => {
      const nouveauxItems = [...state.items];
      const cible = nouveauxItems[exerciseIndex];
      if (!cible || cible.sets.length <= 1) return state;
      const sets = cible.sets.filter((_, i) => i !== setIndex);
      nouveauxItems[exerciseIndex] = { ...cible, sets };
      return { items: nouveauxItems };
    });
  },

  remplacerExercice: (exerciseIndex, nouvelId) => {
    set((state) => {
      const nouveauxItems = [...state.items];
      const cible = nouveauxItems[exerciseIndex];
      if (!cible) return state;
      nouveauxItems[exerciseIndex] = { ...cible, exerciseId: nouvelId };
      return { items: nouveauxItems };
    });
  },

  terminerSeance: async (repo = sessionRepository) => {
    const state = get();
    if (!state.sessionId) return;
    const session: WorkoutSession = {
      id: state.sessionId,
      date: dateAujourdhui(),
      templateId: state.templateId,
      items: state.items,
      finished: true,
    };
    await repo.sauverSession(session);
    set({ actif: false, sessionId: undefined, templateId: undefined, items: [], templateItems: [] });
  },

  annulerSeance: () => {
    set({ actif: false, sessionId: undefined, templateId: undefined, items: [], templateItems: [] });
  },
}));
