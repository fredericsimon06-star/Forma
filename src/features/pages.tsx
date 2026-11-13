import type { SVGProps } from 'react';
import { fr } from '@/i18n/fr';
import { useTheme, type Theme } from '@/stores/theme';
import { IconeAujourdhui, IconeProgression, IconeProgrammes, IconeSeance } from '@/ui/Icones';

function EnTete({ titre }: { titre: string }) {
  return (
    <header className="mb-5">
      <p className="font-titre text-sm font-bold uppercase tracking-[0.25em] text-accent">{fr.app.nom}</p>
      <h1 className="text-5xl">{titre}</h1>
      <div className="slash mt-3" />
    </header>
  );
}

function Page({
  titre,
  vide,
  Icone,
}: {
  titre: string;
  vide: string;
  Icone: (p: SVGProps<SVGSVGElement>) => JSX.Element;
}) {
  return (
    <section>
      <EnTete titre={titre} />
      <div className="hero flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-volt text-[rgb(14_26_22)]">
          <Icone width={28} height={28} />
        </span>
        <p className="font-titre text-2xl font-bold uppercase leading-tight tracking-wide">{vide}</p>
      </div>
    </section>
  );
}

export const Aujourdhui = () => <Page {...fr.pages.aujourdhui} Icone={IconeAujourdhui} />;
export const Seance = () => <Page {...fr.pages.seance} Icone={IconeSeance} />;
export const Programmes = () => <Page {...fr.pages.programmes} Icone={IconeProgrammes} />;
export const Progression = () => <Page {...fr.pages.progression} Icone={IconeProgression} />;

export function Reglages() {
  const { theme, setTheme } = useTheme();
  const choix: [Theme, string][] = [
    ['auto', fr.pages.reglages.auto],
    ['clair', fr.pages.reglages.clair],
    ['sombre', fr.pages.reglages.sombre],
  ];
  return (
    <section>
      <EnTete titre={fr.pages.reglages.titre} />
      <fieldset className="carte">
        <legend className="float-left mb-2 w-full font-titre text-lg font-bold uppercase tracking-wide">
          {fr.pages.reglages.theme}
        </legend>
        <div className="clear-both grid grid-cols-3 gap-2">
          {choix.map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={theme === v}
              onClick={() => setTheme(v)}
              className={`min-h-12 rounded-forma border-2 px-1 font-titre text-base font-bold uppercase tracking-wide transition-colors duration-200 ${
                theme === v ? 'border-bouton bg-bouton text-bouton-texte' : 'border-texte/15'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
