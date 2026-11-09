import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { TabBar } from '@/ui/TabBar';
import { fr } from '@/i18n/fr';

const Aujourdhui = lazy(() => import('@/features/pages').then((m) => ({ default: m.Aujourdhui })));
const Seance = lazy(() => import('@/features/pages').then((m) => ({ default: m.Seance })));
const Programmes = lazy(() => import('@/features/pages').then((m) => ({ default: m.Programmes })));
const Progression = lazy(() => import('@/features/pages').then((m) => ({ default: m.Progression })));
const Reglages = lazy(() => import('@/features/pages').then((m) => ({ default: m.Reglages })));

export function App() {
  return (
    <BrowserRouter>
      <main className="mx-auto max-w-xl px-4 pb-24 pt-6">
        <Suspense fallback={<p>{fr.commun.chargement}</p>}>
          <Routes>
            <Route path="/" element={<Aujourdhui />} />
            <Route path="/seance" element={<Seance />} />
            <Route path="/programmes" element={<Programmes />} />
            <Route path="/progression" element={<Progression />} />
            <Route path="/reglages" element={<Reglages />} />
          </Routes>
        </Suspense>
      </main>
      <TabBar />
    </BrowserRouter>
  );
}
