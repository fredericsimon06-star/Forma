import { describe, it, expect } from 'vitest';
import { Equipment, Profile, Accessoire } from './types';
import {
  calculerBMR,
  calculerTDEE,
  calculerCaloriesCibles,
  calculerObjectifsNutrition,
  calculerMacrosRepas,
  calculerTotauxQuotidiens,
  pourcentageAtteinte,
  categoriserProgression,
  PAL,
  AJUSTEMENT_OBJECTIF,
  REPARTITION_MACROS_DEFAUT,
  PROTEINES_PAR_KG,
} from './nutrition';

describe('nutrition', () => {
  const profilBase: Profile = {
    anneeNaissance: 1990,
    level: 'intermediaire' as const,
    materiel: [] as Equipment[],
    seancesParSemaine: 3,
    reglageAge: 'auto' as const,
    theme: 'clair' as const,
    objectif: 'prise_de_muscle' as const,
    accessoires: [] as Accessoire[],
    dureeMin: 45,
    parqAlerte: false,
  };

  describe('calculerBMR', () => {
    it('calcule BMR homme (Mifflin-St Jeor)', () => {
      const bmr = calculerBMR(profilBase, 80, 180, 'H', new Date('2026-01-01'));
      // 10*80 + 6.25*180 - 5*36 + 5 = 800 + 1125 - 180 + 5 = 1750
      expect(bmr).toBe(1750);
    });

    it('calcule BMR femme', () => {
      const bmr = calculerBMR(profilBase, 65, 165, 'F', new Date('2026-01-01'));
      // 10*65 + 6.25*165 - 5*36 - 161 = 650 + 1031.25 - 180 - 161 = 1340.25
      expect(bmr).toBeCloseTo(1340, 0);
    });
  });

  describe('calculerTDEE', () => {
    it('applique le bon multiplicateur PAL', () => {
      expect(calculerTDEE(1750, 'sedentaire')).toBe(Math.round(1750 * 1.2));
      expect(calculerTDEE(1750, 'modere')).toBe(Math.round(1750 * 1.55));
      expect(calculerTDEE(1750, 'intense')).toBe(Math.round(1750 * 1.725));
    });
  });

  describe('calculerCaloriesCibles', () => {
    it('ajuste selon objectif prise de muscle', () => {
      expect(calculerCaloriesCibles(2500, 'prise_de_muscle')).toBe(2800);
    });
    it('ajuste selon objectif sèche', () => {
      expect(calculerCaloriesCibles(2500, 'seche')).toBe(2200);
    });
    it('ajuste selon objectif force', () => {
      expect(calculerCaloriesCibles(2500, 'force')).toBe(2700);
    });
    it('ne change pas pour remise en forme', () => {
      expect(calculerCaloriesCibles(2500, 'remise_en_forme')).toBe(2500);
    });
  });

  describe('calculerObjectifsNutrition', () => {
    it('retourne objectifs complets pour homme prise de muscle', () => {
      const obj = calculerObjectifsNutrition(profilBase, 80, 180, 'H', 'modere', new Date('2026-01-01'));
      expect(obj.calories).toBeGreaterThan(0);
      expect(obj.proteinesG).toBe(160); // 80 * 2.0
      expect(obj.glucidesG).toBeGreaterThan(0);
      expect(obj.lipidesG).toBeGreaterThan(0);
      // Vérifie cohérence calories = 4P + 4G + 9L
      const kcalCalc = obj.proteinesG * 4 + obj.glucidesG * 4 + obj.lipidesG * 9;
      expect(Math.abs(kcalCalc - obj.calories)).toBeLessThan(20); // marge arrondi
    });

    it('augmente protéines en sèche', () => {
      const profilSeche = { ...profilBase, objectif: 'seche' as const };
      const obj = calculerObjectifsNutrition(profilSeche, 80, 180, 'H', 'modere', new Date('2026-01-01'));
      expect(obj.proteinesG).toBe(184); // 80 * 2.3
    });
  });

  describe('calculerMacrosRepas', () => {
    const catalogue = {
      poulet: { caloriesPour100g: 165, proteinesPour100g: 31, glucidesPour100g: 0, lipidesPour100g: 3.6 },
      riz: { caloriesPour100g: 130, proteinesPour100g: 2.7, glucidesPour100g: 28, lipidesPour100g: 0.3 },
    };

    it('calcule macros pour un repas simple', () => {
      const repas = { items: [{ alimentId: 'poulet', quantiteG: 200 }] };
      const macros = calculerMacrosRepas(repas, catalogue);
      expect(macros.calories).toBe(330);
      expect(macros.proteinesG).toBe(62);
      expect(macros.glucidesG).toBe(0);
      expect(macros.lipidesG).toBe(7.2);
    });

    it('somme plusieurs aliments', () => {
      const repas = {
        items: [
          { alimentId: 'poulet', quantiteG: 100 },
          { alimentId: 'riz', quantiteG: 150 },
        ],
      };
      const macros = calculerMacrosRepas(repas, catalogue);
      expect(macros.calories).toBe(360);
      // 31 + 2.7*1.5 = 31 + 4.05 = 35.05 -> arrondi 1 décimale = 35.1
      expect(macros.proteinesG).toBe(35.1);
    });

    it('ignore aliment inconnu', () => {
      const repas = { items: [{ alimentId: 'inconnu', quantiteG: 100 }] };
      const macros = calculerMacrosRepas(repas, catalogue);
      expect(macros.calories).toBe(0);
    });
  });

  describe('calculerTotauxQuotidiens', () => {
    const catalogue = {
      poulet: { caloriesPour100g: 165, proteinesPour100g: 31, glucidesPour100g: 0, lipidesPour100g: 3.6 },
    };

    it('somme les repas de la journée', () => {
      const repas = [
        { items: [{ alimentId: 'poulet', quantiteG: 100 }] },
        { items: [{ alimentId: 'poulet', quantiteG: 150 }] },
      ];
      const totaux = calculerTotauxQuotidiens(repas, catalogue);
      // 165 + 247.5 = 412.5 -> Math.round = 413
      expect(totaux.calories).toBe(413);
      // 31 + 46.5 = 77.5 -> arrondi 1 décimale
      expect(totaux.proteinesG).toBe(77.5);
    });
  });

  describe('pourcentageAtteinte', () => {
    it('retourne 0 si objectif 0', () => {
      expect(pourcentageAtteinte(100, 0)).toBe(0);
    });
    it('calcule pourcentage correct', () => {
      expect(pourcentageAtteinte(2000, 2500)).toBe(80);
      expect(pourcentageAtteinte(2500, 2500)).toBe(100);
      expect(pourcentageAtteinte(3000, 2500)).toBe(120);
    });
  });

  describe('categoriserProgression', () => {
    it('définit les bonnes catégories', () => {
      expect(categoriserProgression(50)).toBe('deficit');
      expect(categoriserProgression(85)).toBe('proche');
      expect(categoriserProgression(100)).toBe('atteint');
      expect(categoriserProgression(105)).toBe('atteint');
      expect(categoriserProgression(115)).toBe('excès');
    });
  });

  describe('constantes', () => {
    it('PAL a les bonnes valeurs', () => {
      expect(PAL.sedentaire).toBe(1.2);
      expect(PAL.modere).toBe(1.55);
      expect(PAL.intense).toBe(1.725);
    });
    it('AJUSTEMENT_OBJECTIF a les bonnes valeurs', () => {
      expect(AJUSTEMENT_OBJECTIF.prise_de_muscle).toBe(300);
      expect(AJUSTEMENT_OBJECTIF.seche).toBe(-300);
    });
    it('REPARTITION_MACROS_DEFAUT somme à 100', () => {
      for (const [, v] of Object.entries(REPARTITION_MACROS_DEFAUT)) {
        expect(v.proteines + v.glucides + v.lipides).toBe(100);
      }
    });
    it('PROTEINES_PAR_KG cohérentes', () => {
      expect(PROTEINES_PAR_KG.seche).toBeGreaterThan(PROTEINES_PAR_KG.prise_de_muscle);
    });
  });
});