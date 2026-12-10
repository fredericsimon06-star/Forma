import { db, type FormaDB } from './db';
import type { Aliment, Repas, ObjectifsNutrition } from '@/domain/types';

export interface NutritionRepository {
  // Aliments
  getAliments(): Promise<Aliment[]>;
  saveAliment(aliment: Aliment): Promise<void>;
  deleteAliment(id: string): Promise<void>;
  getAliment(id: string): Promise<Aliment | undefined>;

  // Repas
  getRepas(date: string): Promise<Repas[]>;
  saveRepas(repas: Repas): Promise<void>;
  deleteRepas(id: string): Promise<void>;

  // Objectifs nutrition
  getObjectifs(): Promise<ObjectifsNutrition | undefined>;
  saveObjectifs(objectifs: ObjectifsNutrition): Promise<void>;

  // RGPD
  clear(): Promise<void>;
}

export function createLocalNutritionRepository(base: FormaDB = db): NutritionRepository {
  return {
    async getAliments() {
      return base.aliments.toArray();
    },
    async saveAliment(aliment) {
      await base.aliments.put(aliment);
    },
    async deleteAliment(id) {
      await base.aliments.delete(id);
    },
    async getAliment(id) {
      return base.aliments.get(id);
    },

    async getRepas(date) {
      return base.repas.where('date').equals(date).toArray();
    },
    async saveRepas(repas) {
      await base.repas.put(repas);
    },
    async deleteRepas(id) {
      await base.repas.delete(id);
    },

    async getObjectifs() {
      const obj = await base.nutritionObjectifs.get('objectifs');
      return obj?.data;
    },
    async saveObjectifs(objectifs) {
      await base.nutritionObjectifs.put({ id: 'objectifs', data: objectifs });
    },

    async clear() {
      await base.aliments.clear();
      await base.repas.clear();
      await base.nutritionObjectifs.clear();
    },
  };
}

export const nutritionRepository: NutritionRepository = createLocalNutritionRepository();

// Extension de la DB pour la nutrition - sera ajoutée au prochain schema version
// Voir db.ts pour la déclaration des tables