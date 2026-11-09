import { NavLink } from 'react-router-dom';
import { fr } from '@/i18n/fr';

const onglets = [
  { to: '/', label: fr.onglets.aujourdhui, icone: '◔' },
  { to: '/seance', label: fr.onglets.seance, icone: '◉' },
  { to: '/programmes', label: fr.onglets.programmes, icone: '▤' },
  { to: '/progression', label: fr.onglets.progression, icone: '△' },
  { to: '/reglages', label: fr.onglets.reglages, icone: '⚙' },
];

export function TabBar() {
  return (
    <nav
      aria-label={fr.onglets.navigation}
      className="fixed inset-x-0 bottom-0 border-t border-texte/10 bg-carte pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-xl">
        {onglets.map((o) => (
          <li key={o.to} className="flex-1">
            <NavLink
              to={o.to}
              end={o.to === '/'}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors duration-200 ${isActive ? 'font-bold text-accent' : 'text-texte/70'}`
              }
            >
              <span aria-hidden="true" className="text-lg leading-none">
                {o.icone}
              </span>
              {o.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
