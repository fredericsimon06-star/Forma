import { useState } from 'react';
import { EQUIPEMENTS } from '@/domain/exercices';
import { rechercherExercices } from '@/domain/recherche';
import type { Equipment, Exercise } from '@/domain/types';
import { fr } from '@/i18n/fr';
import { libellesExercice, libelleMuscle } from '@/i18n/libelles';
import { IconeRecherche } from '@/ui/Icones';
import { PastilleMateriel } from '@/ui/PastilleMateriel';

/** Recherche d'un exercice à ajouter à une séance. */
export function SelecteurExercice({
  catalogue,
  onChoisir,
  onFermer,
}: {
  catalogue: Record<string, Exercise>;
  onChoisir: (e: Exercise) => void;
  onFermer: () => void;
}) {
  const [texte, setTexte] = useState('');
  const [equipment, setEquipment] = useState<Equipment | ''>('');
  const t = fr.programmes.editeur;
  const resultats = rechercherExercices(
    Object.values(catalogue),
    { texte, ...(equipment ? { equipment } : {}) },
    libellesExercice,
  ).slice(0, 40);
  return (
    <div className="carte mt-3 border-2 border-accent">
      <div className="mb-3 grid grid-cols-[1fr_auto] gap-2">
        <div>
          <label htmlFor="sel-recherche" className="etiquette">
            {t.rechercher}
          </label>
          <div className="relative">
            <IconeRecherche
              className="pointer-events-none absolute left-3 top-3.5 text-texte/60"
              width={20}
              height={20}
            />
            <input
              id="sel-recherche"
              type="search"
              className="champ pl-10"
              placeholder={t.placeholderRecherche}
              value={texte}
              onChange={(e) => setTexte(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label htmlFor="sel-materiel" className="etiquette">
            {fr.exercices.filtres.materiel}
          </label>
          <select
            id="sel-materiel"
            className="champ"
            value={equipment}
            onChange={(e) => setEquipment(e.target.value as Equipment | '')}
          >
            <option value="">{fr.exercices.filtres.tous}</option>
            {EQUIPEMENTS.map((m) => (
              <option key={m} value={m}>
                {fr.bibliotheque.materiel[m]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {resultats.length === 0 ? (
        <p>{t.aucunResultat}</p>
      ) : (
        <ul className="max-h-80 divide-y divide-texte/10 overflow-y-auto">
          {resultats.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="font-titre text-lg font-bold uppercase leading-tight">{e.nom}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <PastilleMateriel equipment={e.equipment} />
                  <span className="text-xs text-texte/70">{e.muscles.map(libelleMuscle).join(', ')}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label={`${t.ajouter} ${e.nom}`}
                className="min-h-12 shrink-0 rounded-xl bg-bouton px-4 font-titre text-lg font-bold uppercase text-bouton-texte"
                onClick={() => onChoisir(e)}
              >
                {t.ajouter}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn-secondaire mt-3" onClick={onFermer}>
        {t.fermer}
      </button>
    </div>
  );
}
