import { NavLink } from 'react-router-dom';
import { fr } from '@/i18n/fr';

/** Bascule entre la bibliothèque de programmes et celle d'exercices. */
export function SousNavigation() {
  const lien = (isActive: boolean) =>
    `flex min-h-12 flex-1 items-center justify-center rounded-xl font-titre text-lg font-bold uppercase tracking-wide transition-colors duration-200 ${
      isActive ? 'bg-bouton text-bouton-texte' : 'text-texte/70'
    }`;
  return (
    <nav
      aria-label={fr.sousNav.libelle}
      className="mb-5 flex gap-1 rounded-2xl border border-texte/10 bg-carte p-1"
    >
      <NavLink to="/programmes" end className={({ isActive }) => lien(isActive)}>
        {fr.sousNav.programmes}
      </NavLink>
      <NavLink to="/programmes/exercices" className={({ isActive }) => lien(isActive)}>
        {fr.sousNav.exercices}
      </NavLink>
    </nav>
  );
}
