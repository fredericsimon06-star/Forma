import { useMemo, useState, useEffect } from 'react';
import { fr } from '@/i18n/fr';
import { EnTete } from '@/ui/EnTete';
import { IconeNutrition } from '@/ui/Icones';
import { useAliments, useRepas, useObjectifsNutrition, useCatalogueAliments, TYPES_REPAS } from '@/stores/nutrition';
import { calculerObjectifsNutrition } from '@/domain/nutrition';
import { calculerMacrosRepas, calculerTotauxQuotidiens, pourcentageAtteinte, categoriserProgression } from '@/domain/nutrition';
import type { Repas } from '@/domain/types';

const AUJOURDHUI = new Date().toISOString().split('T')[0] ?? new Date().toISOString().slice(0, 10);

export function NutritionPage() {
  useAliments();
  const chargerAliments = useAliments(s => s.charger);
  const repasParDate = useRepas(s => s.repasParDate);
  const chargerRepas = useRepas(s => s.charger);
  const objectifs = useObjectifsNutrition(s => s.objectifs);
  const erreurObjectifs = useObjectifsNutrition(s => s.erreur);
  const chargerObjectifs = useObjectifsNutrition(s => s.charger);
  const catalogue = useCatalogueAliments();
  const [dateSelectionnee, setDateSelectionnee] = useState(AUJOURDHUI);
  const [afficherFormulaireObjectifs, setAfficherFormulaireObjectifs] = useState(false);
  const [formObjectifs, setFormObjectifs] = useState({ poidsKg: '', tailleCm: '', sexe: 'H' as 'H' | 'F', activite: 'modere' as const });

  useEffect(() => { chargerAliments(); }, [chargerAliments]);
  useEffect(() => { chargerObjectifs(); }, [chargerObjectifs]);
  useEffect(() => { chargerRepas(dateSelectionnee); }, [chargerRepas, dateSelectionnee]);

  const repasDuJour = useMemo(() => repasParDate[dateSelectionnee] ?? [], [repasParDate, dateSelectionnee]);

  const macrosParRepas = useMemo(() => {
    return TYPES_REPAS.map(t => {
      const repas = repasDuJour.find(r => r.type === t.id);
      if (!repas) return { type: t.id, calories: 0, proteinesG: 0, glucidesG: 0, lipidesG: 0 };
      return { type: t.id, ...calculerMacrosRepas(repas, catalogue) };
    });
  }, [repasDuJour, catalogue]);

  const totaux = useMemo(() => calculerTotauxQuotidiens(repasDuJour, catalogue), [repasDuJour, catalogue]);

  const progression = useMemo(() => {
    if (!objectifs) return null;
    return {
      calories: { valeur: totaux.calories, objectif: objectifs.calories, unite: 'kcal' },
      proteines: { valeur: totaux.proteinesG, objectif: objectifs.proteinesG, unite: 'g' },
      glucides: { valeur: totaux.glucidesG, objectif: objectifs.glucidesG, unite: 'g' },
      lipides: { valeur: totaux.lipidesG, objectif: objectifs.lipidesG, unite: 'g' },
    };
  }, [totaux, objectifs]);

  const statutProgression = useMemo(() => {
    if (!progression) return null;
    return Object.fromEntries(
      Object.entries(progression).map(([k, v]) => [k, categoriserProgression(pourcentageAtteinte(v.valeur, v.objectif))])
    );
  }, [progression]);

  const handleAjouterRepas = async (type: Repas['type']) => {
    // TODO: ouvrir modal ajout aliment au repas
    console.log('Ajouter à', type);
  };

  const handleCalculerObjectifs = async (e: React.FormEvent) => {
    e.preventDefault();
    // Validation côté client avant soumission
    const poids = Number(formObjectifs.poidsKg);
    const taille = Number(formObjectifs.tailleCm);
    if (!poids || poids < 30 || poids > 300) return;
    if (!taille || taille < 100 || taille > 250) return;

    const { calculerEtSauver } = useObjectifsNutrition.getState();
    try {
      await calculerEtSauver(poids, taille, formObjectifs.sexe, formObjectifs.activite);
      setAfficherFormulaireObjectifs(false);
    } catch (err) {
      console.error('Erreur calcul objectifs:', err);
      // L'erreur est affichée par le store via le composant qui l'utilise
    }
  };

  return (
    <section className="flex flex-col gap-6">
      <EnTete titre={fr.nutrition.titre} />

      {/* Barre date + objectifs */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <input
          type="date"
          value={dateSelectionnee}
          onChange={e => setDateSelectionnee(e.target.value)}
          className="input px-3 py-2 text-sm"
        />
        {objectifs ? (
          <button
            type="button"
            onClick={() => setAfficherFormulaireObjectifs(true)}
            className="btn-secondaire text-sm px-3 py-2"
          >
            Modifier objectifs
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAfficherFormulaireObjectifs(true)}
            className="btn-principal text-sm px-3 py-2"
          >
            {fr.nutrition.objectifs.calculer}
          </button>
        )}
      </div>

      {/* Formulaire calcul objectifs */}
      {afficherFormulaireObjectifs && (
        <div className="carte p-4 space-y-4">
          <h3 className="font-titre text-lg font-bold uppercase">{fr.nutrition.objectifs.titre}</h3>
          {erreurObjectifs && (
            <div className="carte border-danger p-3 text-sm text-danger" role="alert">
              {erreurObjectifs}
            </div>
          )}
          <form onSubmit={handleCalculerObjectifs} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-1">{fr.nutrition.objectifs.poids}</label>
              <input
                type="number"
                step="0.1"
                min="30"
                max="300"
                value={formObjectifs.poidsKg}
                onChange={e => setFormObjectifs({ ...formObjectifs, poidsKg: e.target.value })}
                className="input w-full"
                placeholder="75"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{fr.nutrition.objectifs.taille}</label>
              <input
                type="number"
                min="100"
                max="250"
                value={formObjectifs.tailleCm}
                onChange={e => setFormObjectifs({ ...formObjectifs, tailleCm: e.target.value })}
                className="input w-full"
                placeholder="180"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{fr.nutrition.objectifs.sexe}</label>
              <select
                value={formObjectifs.sexe}
                onChange={e => setFormObjectifs({ ...formObjectifs, sexe: e.target.value as 'H' | 'F' })}
                className="input w-full"
              >
                <option value="H">{fr.nutrition.objectifs.homme}</option>
                <option value="F">{fr.nutrition.objectifs.femme}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{fr.nutrition.objectifs.activite}</label>
              <select
                value={formObjectifs.activite}
                onChange={e => setFormObjectifs({ ...formObjectifs, activite: e.target.value as typeof formObjectifs.activite })}
                className="input w-full"
              >
                <option value="sedentaire">{fr.nutrition.objectifs.activiteOptions.sedentaire}</option>
                <option value="leger">{fr.nutrition.objectifs.activiteOptions.leger}</option>
                <option value="modere">{fr.nutrition.objectifs.activiteOptions.modere}</option>
                <option value="intense">{fr.nutrition.objectifs.activiteOptions.intense}</option>
                <option value="tres_intense">{fr.nutrition.objectifs.activiteOptions.tres_intense}</option>
              </select>
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="btn-principal">Enregistrer</button>
              <button type="button" onClick={() => setAfficherFormulaireObjectifs(false)} className="btn-secondaire">Annuler</button>
            </div>
          </form>
        </div>
      )}

      {/* Affichage objectifs */}
      {objectifs && (
        <div className="carte p-4">
          <h3 className="font-titre text-lg font-bold uppercase mb-3">{fr.nutrition.objectifs.titre}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-3 bg-encre/5 rounded-forma">
              <p className="text-2xl font-bold text-volt">{objectifs.calories}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">{fr.nutrition.macros.calories}</p>
            </div>
            <div className="p-3 bg-encre/5 rounded-forma">
              <p className="text-2xl font-bold text-volt">{objectifs.proteinesG}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">{fr.nutrition.macros.proteines}</p>
            </div>
            <div className="p-3 bg-encre/5 rounded-forma">
              <p className="text-2xl font-bold text-volt">{objectifs.glucidesG}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">{fr.nutrition.macros.glucides}</p>
            </div>
            <div className="p-3 bg-encre/5 rounded-forma">
              <p className="text-2xl font-bold text-volt">{objectifs.lipidesG}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">{fr.nutrition.macros.lipides}</p>
            </div>
          </div>
        </div>
      )}

      {/* Barres de progression macros */}
      {progression && (
        <div className="carte p-4 space-y-3">
          <h3 className="font-titre text-lg font-bold uppercase mb-2">{fr.nutrition.macros.progression}</h3>
          {Object.entries(progression).map(([key, v]) => {
            const pct = pourcentageAtteinte(v.valeur, v.objectif);
            const statut = statutProgression?.[key] ?? 'deficit';
            const couleurs: Record<string, string> = {
              deficit: '#EF4444',
              proche: '#F59E0B',
              atteint: '#0B5D4F',
              excès: '#D4FF3A',
            };
            return (
              <div key={key} className="flex items-center gap-3">
                <div className="w-24 text-xs font-medium uppercase text-texte/70">{fr.nutrition.macros[key as keyof typeof fr.nutrition.macros] ?? key}</div>
                <div className="flex-1 h-4 bg-encre/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(pct, 150)}%`, backgroundColor: couleurs[statut] }}
                  />
                </div>
                <div className="w-28 text-right text-sm font-mono" style={{ color: couleurs[statut] }}>
                  {v.valeur}/{v.objectif} {v.unite}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Liste des repas */}
      {repasDuJour.length === 0 && !objectifs ? (
        <div className="hero flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-volt text-[rgb(14_26_22)]">
            <IconeNutrition width={28} height={28} />
          </span>
          <p className="font-titre text-2xl font-bold uppercase leading-tight tracking-wide">
            {fr.nutrition.vide}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {TYPES_REPAS.map(t => {
            const repas = repasDuJour.find(r => r.type === t.id);
            const macros = macrosParRepas.find(m => m.type === t.id);
            return (
              <div key={t.id} className="carte p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-titre text-lg font-bold uppercase">{fr.nutrition.repas[t.id]}</h4>
                  <button
                    type="button"
                    onClick={() => handleAjouterRepas(t.id)}
                    className="btn-secondaire text-sm px-3 py-1"
                  >
                    + {fr.nutrition.ajouter}
                  </button>
                </div>
                {repas ? (
                  <>
                    <ul className="space-y-2 mb-3">
                      {repas.items.map((item, idx) => {
                        const aliment = catalogue[item.alimentId];
                        if (!aliment) return null;
                        const ratio = item.quantiteG / 100;
                        return (
                          <li key={idx} className="flex items-center justify-between text-sm">
                            <span>{aliment.nom} — {item.quantiteG}g</span>
                            <span className="text-texte/70">
                              {Math.round(aliment.caloriesPour100g * ratio)} kcal •
                              {Math.round(aliment.proteinesPour100g * ratio * 10) / 10}g P •
                              {Math.round(aliment.glucidesPour100g * ratio * 10) / 10}g G •
                              {Math.round(aliment.lipidesPour100g * ratio * 10) / 10}g L
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    {repas.note && <p className="text-sm text-texte/70 italic mb-2">« {repas.note} »</p>}
                    <div className="flex items-center justify-between text-sm font-medium border-t pt-2">
                      <span>{fr.nutrition.repas.total}</span>
                      <span>
                        {macros?.calories} kcal • {macros?.proteinesG}g P • {macros?.glucidesG}g G • {macros?.lipidesG}g L
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-texte/50 italic">Aucun aliment</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Totaux du jour */}
      {repasDuJour.length > 0 && (
        <div className="carte p-4 bg-encre/5 rounded-forma">
          <h3 className="font-titre text-lg font-bold uppercase mb-3">Total du jour</h3>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-volt">{totaux.calories}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">Calories</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-volt">{totaux.proteinesG}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">Protéines</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-volt">{totaux.glucidesG}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">Glucides</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-volt">{totaux.lipidesG}</p>
              <p className="text-xs uppercase tracking-wide text-texte/70">Lipides</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}