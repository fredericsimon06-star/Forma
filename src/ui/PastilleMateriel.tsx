import type { SVGProps } from 'react';
import { fr } from '@/i18n/fr';
import type { Equipment } from '@/domain/types';
import {
  IconeBarre,
  IconeElastique,
  IconeLest,
  IconeMachine,
  IconePoidsDuCorps,
  IconeSeance,
} from './Icones';

type Style = { Icone: (p: SVGProps<SVGSVGElement>) => JSX.Element; classes: string };

/** Une couleur par type de matériel (texte foncé sur fond clair, l'inverse en mode sombre : contraste AA). */
const STYLES: Record<Equipment, Style> = {
  poids_du_corps: {
    Icone: IconePoidsDuCorps,
    classes: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100',
  },
  halteres: {
    Icone: IconeSeance,
    classes: 'bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-100',
  },
  elastique: {
    Icone: IconeElastique,
    classes: 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-100',
  },
  barre: { Icone: IconeBarre, classes: 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100' },
  machine: {
    Icone: IconeMachine,
    classes: 'bg-slate-200 text-slate-900 dark:bg-slate-700/60 dark:text-slate-100',
  },
  lest: { Icone: IconeLest, classes: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100' },
};

export function PastilleMateriel({ equipment, court }: { equipment: Equipment; court?: boolean }) {
  const { Icone, classes } = STYLES[equipment];
  const label = fr.bibliotheque.materiel[equipment];
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-titre text-sm font-bold uppercase tracking-wide ${classes}`}
    >
      <Icone width={14} height={14} />
      <span className={court ? 'sr-only' : undefined}>{label}</span>
    </span>
  );
}
