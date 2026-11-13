import { IconeCoche } from './Icones';

type Valeur = string | number | boolean;

export interface Option<T extends Valeur> {
  valeur: T;
  label: string;
  description?: string;
}

const COLONNES = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
} as const;

interface Commun<T extends Valeur> {
  legende: string;
  legendeVisible?: boolean;
  nom: string;
  options: Option<T>[];
  colonnes?: keyof typeof COLONNES;
}

function Contenu({
  o,
  coche,
  carre,
  compact,
}: {
  o: Option<Valeur>;
  coche: boolean;
  carre?: boolean;
  compact?: boolean;
}) {
  return (
    <span
      className={`flex min-h-14 w-full items-center gap-3 rounded-forma ${compact ? 'justify-center text-center' : 'justify-between text-left'} border-2 px-4 py-2 transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-fond ${
        coche ? 'border-bouton bg-bouton text-bouton-texte' : 'border-texte/15 bg-carte'
      }`}
    >
      <span className="flex flex-col">
        <span className="font-titre text-xl font-bold uppercase leading-tight tracking-wide">{o.label}</span>
        {o.description && (
          <span className={`text-sm ${coche ? 'text-bouton-texte/80' : 'text-texte/70'}`}>
            {o.description}
          </span>
        )}
      </span>
      {!compact && (
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 transition-colors duration-200 ${carre ? 'rounded-md' : 'rounded-full'} ${
            coche ? 'border-bouton-texte bg-bouton-texte text-bouton' : 'border-texte/30'
          }`}
        >
          {coche && <IconeCoche width={14} height={14} />}
        </span>
      )}
    </span>
  );
}

function Legende({ texte, visible }: { texte: string; visible?: boolean }) {
  return (
    <legend className={visible ? 'mb-2 font-titre text-lg font-bold uppercase tracking-wide' : 'sr-only'}>
      {texte}
    </legend>
  );
}

/** Choix unique : vrais boutons radio (clavier et lecteur d'écran), zones tactiles ≥ 48 px. */
export function ChoixUnique<T extends Valeur>(p: Commun<T> & { valeur?: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="mb-5 min-w-0">
      <Legende texte={p.legende} visible={p.legendeVisible} />
      <div className={`grid gap-2 ${COLONNES[p.colonnes ?? 1]}`}>
        {p.options.map((o) => (
          <label key={String(o.valeur)} className="block">
            <input
              type="radio"
              name={p.nom}
              className="peer sr-only"
              checked={p.valeur === o.valeur}
              onChange={() => p.onChange(o.valeur)}
            />
            <Contenu o={o} coche={p.valeur === o.valeur} compact={(p.colonnes ?? 1) > 1} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Choix multiple : cases à cocher. */
export function ChoixMultiple<T extends string>(p: Commun<T> & { valeurs: T[]; onToggle: (v: T) => void }) {
  return (
    <fieldset className="mb-5 min-w-0">
      <Legende texte={p.legende} visible={p.legendeVisible} />
      <div className={`grid gap-2 ${COLONNES[p.colonnes ?? 1]}`}>
        {p.options.map((o) => (
          <label key={o.valeur} className="block">
            <input
              type="checkbox"
              name={p.nom}
              className="peer sr-only"
              checked={p.valeurs.includes(o.valeur)}
              onChange={() => p.onToggle(o.valeur)}
            />
            <Contenu o={o} coche={p.valeurs.includes(o.valeur)} carre compact={(p.colonnes ?? 1) > 1} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
