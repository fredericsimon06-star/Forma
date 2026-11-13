import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { TabBar } from '@/ui/TabBar';
import { fr } from '@/i18n/fr';
import { onboardingPasse, useProfil } from '@/stores/profile';

const Onboarding = lazy(() =>
  import('@/features/onboarding/Onboarding').then((m) => ({ default: m.Onboarding })),
);
const Aujourdhui = lazy(() => import('@/features/pages').then((m) => ({ default: m.Aujourdhui })));
const Seance = lazy(() => import('@/features/pages').then((m) => ({ default: m.Seance })));
const Programmes = lazy(() => import('@/features/pages').then((m) => ({ default: m.Programmes })));
const Progression = lazy(() => import('@/features/pages').then((m) => ({ default: m.Progression })));
const Reglages = lazy(() => import('@/features/pages').then((m) => ({ default: m.Reglages })));

/** Sans profil et sans choix de passer l'onboarding, on envoie vers l'accueil de configuration. */
function GardeProfil({ children }: { children: ReactNode }) {
  const statut = useProfil((s) => s.statut);
  const profil = useProfil((s) => s.profil);
  const charger = useProfil((s) => s.charger);
  useEffect(() => {
    void charger();
  }, [charger]);
  if (statut === 'chargement') return <p className="p-4">{fr.commun.chargement}</p>;
  if (!profil && !onboardingPasse()) return <Navigate to="/bienvenue" replace />;
  return children;
}

function MiseEnPage() {
  return (
    <>
      <main className="mx-auto max-w-xl px-4 pb-32 pt-6">
        <Suspense fallback={<p>{fr.commun.chargement}</p>}>
          <Outlet />
        </Suspense>
      </main>
      <TabBar />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-4">{fr.commun.chargement}</p>}>
        <Routes>
          <Route path="/bienvenue" element={<Onboarding />} />
          <Route
            element={
              <GardeProfil>
                <MiseEnPage />
              </GardeProfil>
            }
          >
            <Route path="/" element={<Aujourdhui />} />
            <Route path="/seance" element={<Seance />} />
            <Route path="/programmes" element={<Programmes />} />
            <Route path="/progression" element={<Progression />} />
            <Route path="/reglages" element={<Reglages />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
