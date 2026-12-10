import { NavLink } from 'react-router-dom';
import { fr } from '@/i18n/fr';
import { IconeAujourdhui, IconeNutrition, IconeProgression, IconeProgrammes, IconeReglages, IconeSeance } from './Icones';

const onglets = [
  { to: '/', label: fr.onglets.aujourdhui, Icone: IconeAujourdhui },
  { to: '/seance', label: fr.onglets.seance, Icone: IconeSeance },
  { to: '/programmes', label: fr.onglets.programmes, Icone: IconeProgrammes },
  { to: '/progression', label: fr.onglets.progression, Icone: IconeProgression },
  { to: '/nutrition', label: fr.onglets.nutrition, Icone: IconeNutrition },
  { to: '/reglages', label: fr.onglets.reglages, Icone: IconeReglages },
];

export function TabBar() {
  return (
    <nav
      aria-label={fr.onglets.navigation}
      className="fixed inset-x-0 bottom-0 z-10 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul className="mx-auto flex max-w-xl gap-1 rounded-[22px] bg-encre p-1.5 shadow-[0_8px_30px_rgb(0_0_0/0.28)]">
        {onglets.map(({ to, label, Icone }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl font-titre text-xs font-bold uppercase tracking-wide transition-colors duration-200 ${
                  isActive ? 'bg-volt text-[rgb(14_26_22)]' : 'text-sur-encre/75'
                }`
              }
            >
              <Icone width={22} height={22} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
