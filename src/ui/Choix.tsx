type Valeur = string | number | boolean;

export interface Option<T extends Valeur> {
  valeur: T;
  label: string;
  description?: string;
}

const COLONNES = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' } as const;
const CARTE =
  'flex min-h-12 w-full flex-col justify-center rounded-forma border border-texte/20 bg-carte px-4 py-2 text-left transition-colors duration-200 ' +
  'peer-checked:border-accent peer-checked:bg-accent/10 peer-focus-visible:ring-2 peer-focus-visible:ring-accent';

interface Commun<T extends Valeur> {
  legende: string;
  legendeVisible?: boolean;
  nom: string;
  options: Option<T>[];
  colonnes?: keyof typeof COLONNES;
}

function Contenu({ o }: { o: Option<Valeur> }) {
  return (
    <span className={CARTE}>
      <span className="font-bold">{o.label}</span>
      {o.description && <span className="text-sm text-texte/70">{o.description}</span>}
    </span>
  );
}

function Legende({ texte, visible }: { texte: string; visible?: boolean }) {
  return <legend className={visible ? 'mb-2 font-titre font-bold' : 'sr-only'}>{texte}</legend>;
}

/** Choix unique : vrais boutons radio (clavier et lecteur d'écran), zones tactiles ≥ 48 px. */
export function ChoixUnique<T extends Valeur>(p: Commun<T> & { valeur?: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="mb-4 min-w-0">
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
            <Contenu o={o} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Choix multiple : cases à cocher. */
export function ChoixMultiple<T extends string>(p: Commun<T> & { valeurs: T[]; onToggle: (v: T) => void }) {
  return (
    <fieldset className="mb-4 min-w-0">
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
            <Contenu o={o} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
