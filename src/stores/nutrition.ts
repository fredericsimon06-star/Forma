import { create } from 'zustand';
import { nutritionRepository, type NutritionRepository } from '@/data/nutrition';
import type { Aliment, Repas, ObjectifsNutrition, RepasType } from '@/domain/types';
import { calculerObjectifsNutrition } from '@/domain/nutrition';
import { useProfil } from './profile';

interface AlimentsState {
  aliments: Aliment[];
  charger: (repo?: NutritionRepository) => Promise<void>;
  ajouter: (aliment: Aliment, repo?: NutritionRepository) => Promise<void>;
  supprimer: (id: string, repo?: NutritionRepository) => Promise<void>;
}

export const useAliments = create<AlimentsState>((set, get) => ({
  aliments: [],
  charger: async (repo = nutritionRepository) => {
    const aliments = await repo.getAliments();
    set({ aliments });
  },
  ajouter: async (aliment, repo = nutritionRepository) => {
    await repo.saveAliment(aliment);
    set({ aliments: [...get().aliments, aliment] });
  },
  supprimer: async (id, repo = nutritionRepository) => {
    await repo.deleteAliment(id);
    set({ aliments: get().aliments.filter(a => a.id !== id) });
  },
}));

interface RepasState {
  repasParDate: Record<string, Repas[]>;
  charger: (date: string, repo?: NutritionRepository) => Promise<void>;
  ajouter: (repas: Repas, repo?: NutritionRepository) => Promise<void>;
  supprimer: (id: string, date: string, repo?: NutritionRepository) => Promise<void>;
}

export const useRepas = create<RepasState>((set, get) => ({
  repasParDate: {},
  charger: async (date, repo = nutritionRepository) => {
    const repas = await repo.getRepas(date);
    set({ repasParDate: { ...get().repasParDate, [date]: repas } });
  },
  ajouter: async (repas, repo = nutritionRepository) => {
    await repo.saveRepas(repas);
    const dateRepas = get().repasParDate[repas.date] ?? [];
    set({ repasParDate: { ...get().repasParDate, [repas.date]: [...dateRepas, repas] } });
  },
  supprimer: async (id, date, repo = nutritionRepository) => {
    await repo.deleteRepas(id);
    const dateRepas = get().repasParDate[date] ?? [];
    set({ repasParDate: { ...get().repasParDate, [date]: dateRepas.filter(r => r.id !== id) } });
  },
}));

interface ObjectifsNutritionState {
  objectifs?: ObjectifsNutrition;
  erreur?: string;
  charger: (repo?: NutritionRepository) => Promise<void>;
  calculerEtSauver: (poidsKg: number, tailleCm: number, sexe: 'H' | 'F', pal?: 'sedentaire' | 'leger' | 'modere' | 'intense' | 'tres_intense', repo?: NutritionRepository) => Promise<void>;
  sauver: (objectifs: ObjectifsNutrition, repo?: NutritionRepository) => Promise<void>;
  effacerErreur: () => void;
}

export const useObjectifsNutrition = create<ObjectifsNutritionState>((set) => ({
  objectifs: undefined,
  erreur: undefined,
  charger: async (repo = nutritionRepository) => {
    const objectifs = await repo.getObjectifs();
    set({ objectifs, erreur: undefined });
  },
  calculerEtSauver: async (poidsKg, tailleCm, sexe, pal = 'modere', repo = nutritionRepository) => {
    set({ erreur: undefined });
    const profil = useProfil.getState().profil;
    if (!profil) {
      set({ erreur: 'Profil non chargé. Veuillez compléter l\'onboarding.' });
      throw new Error('Profil non chargé');
    }
    // Validation des paramètres
    if (poidsKg < 30 || poidsKg > 300) {
      set({ erreur: 'Poids invalide (30-300 kg)' });
      throw new Error('Poids invalide');
    }
    if (tailleCm < 100 || tailleCm > 250) {
      set({ erreur: 'Taille invalide (100-250 cm)' });
      throw new Error('Taille invalide');
    }
    const objectifs = calculerObjectifsNutrition(profil, poidsKg, tailleCm, sexe, pal);
    await repo.saveObjectifs(objectifs);
    set({ objectifs, erreur: undefined });
  },
  sauver: async (objectifs, repo = nutritionRepository) => {
    await repo.saveObjectifs(objectifs);
    set({ objectifs, erreur: undefined });
  },
  effacerErreur: () => set({ erreur: undefined }),
}));

// Catalogue d'aliments combiné (seed + perso) pour calculs
export function useCatalogueAliments(): Readonly<Record<string, Aliment>> {
  const aliments = useAliments(s => s.aliments);
  return Object.fromEntries(aliments.map(a => [a.id, a]));
}

// Helpers pour types de repas
export const TYPES_REPAS: { id: RepasType; label: string; ordre: number }[] = [
  { id: 'petit_dejeuner', label: 'Petit-déjeuner', ordre: 0 },
  { id: 'dejeuner', label: 'Déjeuner', ordre: 1 },
  { id: 'diner', label: 'Dîner', ordre: 2 },
  { id: 'collation', label: 'Collation', ordre: 3 },
];