import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { TabBar } from '@/ui/TabBar';
import { fr } from '@/i18n/fr';
import { onboardingPasse, useProfil } from '@/stores/profile';

const Onboarding = lazy(() =>
  import('@/features/onboarding/Onboarding').then((m) => ({ default: m.Onboarding })),
);
const Aujourdhui = lazy(() =>
  import('@/features/accueil/AccueilPage').then((m) => ({ default: m.AujourdhuiPage })),
);
const Seance = lazy(() =>
  import('@/features/seance/SeancePage').then((m) => ({ default: m.SeancePage })),
);
const AvecBibliotheque = lazy(() =>
  import('@/features/programs/AvecBibliotheque').then((m) => ({ default: m.AvecBibliotheque })),
);
const ProgrammesPage = lazy(() =>
  import('@/features/programs/ProgrammesPage').then((m) => ({ default: m.ProgrammesPage })),
);
const ProgrammeDetail = lazy(() =>
  import('@/features/programs/ProgrammeDetail').then((m) => ({ default: m.ProgrammeDetail })),
);
const ProgrammeEditor = lazy(() =>
  import('@/features/programs/ProgrammeEditor').then((m) => ({ default: m.ProgrammeEditor })),
);
const ExercicesPage = lazy(() =>
  import('@/features/exercises/ExercicesPage').then((m) => ({ default: m.ExercicesPage })),
);
const ExerciceDetail = lazy(() =>
  import('@/features/exercises/ExerciceDetail').then((m) => ({ default: m.ExerciceDetail })),
);
const ExerciceForm = lazy(() =>
  import('@/features/exercises/ExerciceForm').then((m) => ({ default: m.ExerciceForm })),
);
const Progression = lazy(() => import('@/features/progress/Progression').then((m) => ({ default: m.Progression })));
const Reglages = lazy(() =>
  import('@/features/reglages/ReglagesPage').then((m) => ({ default: m.ReglagesPage })),
);
const Nutrition = lazy(() =>
  import('@/features/nutrition/NutritionPage').then((m) => ({ default: m.NutritionPage })),
);

/** Sans profil et sans choix de passer l'onboarding, on envoie vers l'accueil de configuration. */
function GardeProfil({ children }: { children: ReactNode }) {
  const statut = useProfil((s) => s.statut);
  const profil = useProfil((s) => s.profil);
  const charger = useProfil((s) => s.charger);
  useEffect(() => {
    void charger();
  }, [charger]);
  if (statut === 'chargement') return <p className="p-4">{fr.commun.chargement}</p>;
  const onboardingDone = onboardingPasse();
  console.log('GardeProfil:', { statut, profil: !!profil, onboardingDone });
  if (!profil && !onboardingDone) return <Navigate to="/bienvenue" replace />;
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
            <Route path="/programmes" element={<AvecBibliotheque />}>
              <Route index element={<ProgrammesPage />} />
              <Route path="nouveau" element={<ProgrammeEditor />} />
              <Route path="exercices" element={<ExercicesPage />} />
              <Route path="exercices/nouveau" element={<ExerciceForm />} />
              <Route path="exercices/:id" element={<ExerciceDetail />} />
              <Route path=":id" element={<ProgrammeDetail />} />
              <Route path=":id/modifier" element={<ProgrammeEditor />} />
            </Route>
            <Route path="/progression" element={<Progression />} />
            <Route path="/nutrition" element={<Nutrition />} />
            <Route path="/reglages" element={<Reglages />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
