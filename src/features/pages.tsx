import { fr } from '@/i18n/fr';
import { useTheme, type Theme } from '@/stores/theme';

function Page({ titre, vide }: { titre: string; vide: string }) {
  return (
    <section>
      <h1 className="mb-4 text-2xl font-extrabold">{titre}</h1>
      <p className="carte">{vide}</p>
    </section>
  );
}

export const Aujourdhui = () => <Page {...fr.pages.aujourdhui} />;
export const Seance = () => <Page {...fr.pages.seance} />;
export const Programmes = () => <Page {...fr.pages.programmes} />;
export const Progression = () => <Page {...fr.pages.progression} />;

export function Reglages() {
  const { theme, setTheme } = useTheme();
  const choix: [Theme, string][] = [
    ['auto', fr.pages.reglages.auto],
    ['clair', fr.pages.reglages.clair],
    ['sombre', fr.pages.reglages.sombre],
  ];
  return (
    <section>
      <h1 className="mb-4 text-2xl font-extrabold">{fr.pages.reglages.titre}</h1>
      <fieldset className="carte">
        <legend className="mb-2 font-titre font-bold">{fr.pages.reglages.theme}</legend>
        <div className="flex gap-2">
          {choix.map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={theme === v}
              onClick={() => setTheme(v)}
              className={`min-h-12 flex-1 rounded-forma border px-3 transition-colors duration-200 ${theme === v ? 'border-accent bg-accent text-fond' : 'border-texte/20'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
