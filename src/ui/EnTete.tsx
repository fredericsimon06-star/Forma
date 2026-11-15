import type { ReactNode } from 'react';
import { fr } from '@/i18n/fr';

/** En-tête de page : nom de l'app, grand titre condensé et trait incliné. */
export function EnTete({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <header className="mb-5">
      <p className="font-titre text-sm font-bold uppercase tracking-[0.25em] text-accent">{fr.app.nom}</p>
      <h1 className="text-5xl">{titre}</h1>
      <div className="slash mt-3" />
      {children}
    </header>
  );
}
