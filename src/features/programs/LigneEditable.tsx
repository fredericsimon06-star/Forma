import { useEffect, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { alternativesMemeMouvement } from '@/domain/recherche';
import type { Exercise, SessionTemplateItem } from '@/domain/types';
import { fr } from '@/i18n/fr';
import { IconePoignee } from '@/ui/Icones';
import { PastilleMateriel } from '@/ui/PastilleMateriel';

/** Champ numérique validé quand on quitte le champ (ou avec Entrée) : on peut effacer et retaper sans que la valeur saute. */
function ChampNombre({
  valeur,
  onValeur,
  label,
}: {
  valeur: number;
  onValeur: (n: number) => void;
  label: string;
}) {
  const [texte, setTexte] = useState(String(valeur));
  useEffect(() => setTexte(String(valeur)), [valeur]);
  const valider = () => (texte === '' ? setTexte(String(valeur)) : onValeur(Number(texte)));
  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      aria-label={label}
      className="champ px-1 text-center font-titre text-xl font-bold"
      value={texte}
      onChange={(e) => setTexte(e.target.value.replace(/\D/g, '').slice(0, 3))}
      onBlur={valider}
      onKeyDown={(e) => e.key === 'Enter' && valider()}
    />
  );
}

export function LigneEditable({
  index,
  total,
  item,
  exercise,
  catalogue,
  onChange,
  onDeplacer,
  onRetirer,
  onRemplacer,
}: {
  index: number;
  total: number;
  item: SessionTemplateItem;
  exercise: Exercise | undefined;
  catalogue: Record<string, Exercise>;
  onChange: (patch: Partial<SessionTemplateItem>) => void;
  onDeplacer: (vers: number) => void;
  onRetirer: () => void;
  onRemplacer: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(index),
  });
  const t = fr.programmes.editeur;
  const nom = exercise?.nom ?? item.exerciseId;
  const alternatives = exercise ? alternativesMemeMouvement(exercise, catalogue) : [];
  const bouton =
    'flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 border-texte/15 font-titre text-xl font-bold disabled:opacity-30';
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`carte mb-2 ${isDragging ? 'relative z-10 border-accent shadow-lg' : ''}`}
    >
      <div className="mb-2 flex items-center gap-2">
        <button
          type="button"
          aria-label={t.deplacer(nom)}
          className={`${bouton} touch-none cursor-grab`}
          {...attributes}
          {...listeners}
        >
          <IconePoignee width={22} height={22} />
        </button>
        <p className="min-w-0 flex-1 font-titre text-xl font-bold uppercase leading-tight">{nom}</p>
        <button
          type="button"
          aria-label={t.retirer(nom)}
          className={`${bouton} text-danger`}
          onClick={onRetirer}
        >
          ×
        </button>
      </div>
      <div className="mb-3 flex items-center justify-between gap-2">
        {exercise ? <PastilleMateriel equipment={exercise.equipment} /> : <span />}
        <div className="flex gap-2">
          <button
            type="button"
            aria-label={t.monter(nom)}
            className={bouton}
            disabled={index === 0}
            onClick={() => onDeplacer(index - 1)}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={t.descendre(nom)}
            className={bouton}
            disabled={index === total - 1}
            onClick={() => onDeplacer(index + 1)}
          >
            ↓
          </button>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {(
          [
            ['series', t.colonnes.series, item.series],
            ['repsMin', t.colonnes.min, item.repsMin],
            ['repsMax', t.colonnes.max, item.repsMax],
            ['reposS', t.colonnes.repos, item.reposS],
          ] as const
        ).map(([cle, label, valeur]) => (
          <div key={cle}>
            <span className="etiquette text-center">{label}</span>
            <ChampNombre
              valeur={valeur}
              label={t.champ(label, nom)}
              onValeur={(n) => onChange({ [cle]: n })}
            />
          </div>
        ))}
      </div>
      {exercise && alternatives.length > 0 && (
        <div className="mt-2">
          <select
            aria-label={t.remplacer(nom)}
            className="champ"
            value=""
            onChange={(e) => e.target.value && onRemplacer(e.target.value)}
          >
            <option value="">{t.garder}</option>
            {alternatives.map((a) => (
              <option key={a.id} value={a.id}>{`${fr.bibliotheque.materiel[a.equipment]} — ${a.nom}`}</option>
            ))}
          </select>
        </div>
      )}
    </li>
  );
}
