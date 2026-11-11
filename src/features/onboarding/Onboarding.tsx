import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fr } from '@/i18n/fr';
import { MineurRefuseError } from '@/data/repositories';
import { anneeValide, brouillonVide, construireProfil, estMineur, type Brouillon } from '@/domain/onboarding';
import { passerOnboarding, useProfil } from '@/stores/profile';
import { useTheme } from '@/stores/theme';
import { EtapeMateriel, EtapeNiveau, EtapeObjectif, EtapeParq, EtapeProfil, Recapitulatif } from './steps';

const TOTAL = 5;

export function Onboarding() {
  const navigate = useNavigate();
  const enregistrer = useProfil((s) => s.enregistrer);
  const [etape, setEtape] = useState(1);
  const [recap, setRecap] = useState(false);
  const [b, setB] = useState<Brouillon>(brouillonVide);
  const [mineur, setMineur] = useState(false);
  const [erreur, setErreur] = useState(false);
  const maj = (patch: Partial<Brouillon>) => setB((x) => ({ ...x, ...patch }));
  const t = fr.onboarding;

  const peutContinuer =
    (etape === 1 && b.objectif !== undefined) ||
    (etape === 2 && b.level !== undefined) ||
    (etape === 3 && b.materiel.length > 0) ||
    (etape === 4 && anneeValide(b.anneeNaissance)) ||
    etape === 5;

  function passer() {
    passerOnboarding();
    navigate('/', { replace: true });
  }

  function suivant() {
    if (etape === 4 && anneeValide(b.anneeNaissance) && estMineur(b.anneeNaissance)) {
      setMineur(true); // accès refusé : rien n'est enregistré
      return;
    }
    setEtape((e) => Math.min(TOTAL, e + 1));
  }

  async function terminer() {
    setErreur(false);
    try {
      await enregistrer(construireProfil(b, useTheme.getState().theme));
      navigate('/', { replace: true });
    } catch (e) {
      if (e instanceof MineurRefuseError) setMineur(true);
      else setErreur(true);
    }
  }

  if (mineur) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-6">
        <h1 className="mb-3 text-2xl font-extrabold">{t.mineur.titre}</h1>
        <p className="carte mb-4">{t.mineur.texte}</p>
        <button
          type="button"
          className="btn-secondaire"
          onClick={() => {
            setMineur(false);
            maj({ anneeNaissance: undefined });
          }}
        >
          {t.mineur.corriger}
        </button>
      </main>
    );
  }

  const contenu = recap ? (
    <Recapitulatif b={b} />
  ) : etape === 1 ? (
    <EtapeObjectif b={b} maj={maj} />
  ) : etape === 2 ? (
    <EtapeNiveau b={b} maj={maj} />
  ) : etape === 3 ? (
    <EtapeMateriel b={b} maj={maj} />
  ) : etape === 4 ? (
    <EtapeProfil b={b} maj={maj} />
  ) : (
    <EtapeParq b={b} maj={maj} />
  );

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col px-4 pb-6 pt-6">
      <header className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm text-texte/70">{t.etape(etape, TOTAL)}</p>
          <button
            type="button"
            onClick={passer}
            className="min-h-12 px-2 text-sm font-bold text-accent underline"
          >
            {t.passer}
          </button>
        </div>
        <div
          role="progressbar"
          aria-label={t.progression}
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={etape}
          className="h-2 rounded-full bg-texte/10"
        >
          <div
            className="h-2 rounded-full bg-accent transition-all duration-200"
            style={{ width: `${(etape / TOTAL) * 100}%` }}
          />
        </div>
      </header>
      <main className="flex-1">
        {contenu}
        {erreur && (
          <p role="alert" className="carte border border-secondaire font-bold">
            {t.erreurEnregistrement}
          </p>
        )}
      </main>
      <footer className="mt-6 grid gap-2">
        {recap ? (
          <button type="button" className="btn-principal" onClick={() => void terminer()}>
            {t.commencer}
          </button>
        ) : etape === 5 ? (
          <>
            <button type="button" className="btn-principal" onClick={() => setRecap(true)}>
              {t.parq.voirRecap}
            </button>
            <button
              type="button"
              className="btn-secondaire"
              onClick={() => {
                maj({ parq: {} });
                setRecap(true);
              }}
            >
              {t.parq.passer}
            </button>
          </>
        ) : (
          <button type="button" className="btn-principal" disabled={!peutContinuer} onClick={suivant}>
            {t.continuer}
          </button>
        )}
        {(recap || etape > 1) && (
          <button
            type="button"
            className="btn-secondaire"
            onClick={() => (recap ? setRecap(false) : setEtape((e) => e - 1))}
          >
            {t.precedent}
          </button>
        )}
      </footer>
    </div>
  );
}
