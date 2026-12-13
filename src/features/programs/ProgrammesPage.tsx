import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fr } from '@/i18n/fr';
import { OBJECTIFS, NIVEAUX } from '@/domain/onboarding';
import {
  dureeProgrammeMin,
  filtrerProgrammes,
  materielRequis,
  type FiltresProgrammes,
} from '@/domain/programmes';
import type { Level, Objectif, Programme } from '@/domain/types';
import { useCatalogue, useProgrammes } from '@/stores/bibliotheque';
import { useProfil } from '@/stores/profile';
import { EnTete } from '@/ui/EnTete';
import { PastilleMateriel } from '@/ui/PastilleMateriel';
import { SousNavigation } from '@/ui/SousNavigation';

const JOURS = [2, 3, 4, 5, 6] as const;
const DUREES = [30, 45, 60, 75] as const;

export function CartePogramme({ p }: { p: Programme }) {
  const catalogue = useCatalogue();
  const d = dureeProgrammeMin(p, catalogue);
  const materiel = materielRequis(p, catalogue).materiel;
  const f = fr.formats;
  return (
    <Link
      to={`/programmes/${p.id}`}
      className="carte block transition-transform duration-200 active:scale-[0.99]"
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <h2 className="font-titre text-3xl font-extrabold uppercase italic leading-none">{p.nom}</h2>
        {p.personnalise && (
          <span className="shrink-0 rounded-full bg-bouton px-2 py-0.5 font-titre text-sm font-bold uppercase text-bouton-texte">
            {fr.programmes.perso}
          </span>
        )}
      </div>
      <p className="mb-2 line-clamp-2 text-sm text-texte/80">{p.description}</p>
      <p className="mb-2 font-titre text-lg font-bold uppercase tracking-wide">
        {f.seances(p.seances.length)} · {f.jours(p.joursMin, p.joursMax)} · {f.duree(d.min, d.max)}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {materiel.map((m) => (
          <PastilleMateriel key={m} equipment={m} />
        ))}
      </div>
    </Link>
  );
}

export function ProgrammesPage() {
  const navigate = useNavigate();
  const catalogue = useCatalogue();
  const programmes = useProgrammes();
  const profil = useProfil((s) => s.profil);
  const [objectif, setObjectif] = useState<Objectif | ''>('');
  const [niveau, setNiveau] = useState<Level | ''>('');
  const [jours, setJours] = useState<number | ''>('');
  const [duree, setDuree] = useState<number | ''>('');
  const [monMateriel, setMonMateriel] = useState(false);
  const t = fr.programmes;

  const filtres: FiltresProgrammes = {
    ...(objectif ? { objectif } : {}),
    ...(niveau ? { niveau } : {}),
    ...(jours !== '' ? { jours } : {}),
    ...(duree !== '' ? { dureeMaxMin: duree } : {}),
    // Inclure les programmes femmes spécifiques quand le profil est féminin (APRÈS les filtres utilisateur pour ne pas les écraser)
    ...(monMateriel && profil && profil.sexe === 'femme' && !objectif && !niveau
      ? { objectif: 'prise_de_muscle', niveau: profil.level }
      : {}),
    ...(monMateriel && profil
      ? { materiel: { materiel: profil.materiel, accessoires: profil.accessoires } }
      : {}),
  };
  const liste = filtrerProgrammes(programmes, filtres, catalogue);
  const filtreActif = Object.keys(filtres).length > 0;
  const reinitialiser = () => {
    setObjectif('');
    setNiveau('');
    setJours('');
    setDuree('');
    setMonMateriel(false);
  };

  return (
    <section>
      <EnTete titre={t.titre}>
        <p className="mt-3 text-texte/70">{t.sousTitre}</p>
      </EnTete>
      <SousNavigation />

      <fieldset className="carte mb-4">
        <legend className="float-left mb-2 w-full font-titre text-lg font-bold uppercase tracking-wide">
          {t.filtres.titre}
        </legend>
        <div className="clear-both grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="f-objectif" className="etiquette">
              {t.filtres.objectif}
            </label>
            <select
              id="f-objectif"
              className="champ"
              value={objectif}
              onChange={(e) => setObjectif(e.target.value as Objectif | '')}
            >
              <option value="">{t.filtres.tous}</option>
              {OBJECTIFS.map((o) => (
                <option key={o} value={o}>
                  {fr.objectifs[o]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-niveau" className="etiquette">
              {t.filtres.niveau}
            </label>
            <select
              id="f-niveau"
              className="champ"
              value={niveau}
              onChange={(e) => setNiveau(e.target.value as Level | '')}
            >
              <option value="">{t.filtres.tous}</option>
              {NIVEAUX.map((n) => (
                <option key={n} value={n}>
                  {fr.niveaux[n]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-jours" className="etiquette">
              {t.filtres.jours}
            </label>
            <select
              id="f-jours"
              className="champ"
              value={jours}
              onChange={(e) => setJours(e.target.value === '' ? '' : Number(e.target.value))}
            >
              <option value="">{t.filtres.tous}</option>
              {JOURS.map((j) => (
                <option key={j} value={j}>
                  {t.filtres.jourOption(j)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-duree" className="etiquette">
              {t.filtres.duree}
            </label>
            <select
              id="f-duree"
              className="champ"
              value={duree}
              onChange={(e) => setDuree(e.target.value === '' ? '' : Number(e.target.value))}
            >
              <option value="">{t.filtres.toutes}</option>
              {DUREES.map((d) => (
                <option key={d} value={d}>
                  {t.filtres.dureeOption(d)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {profil && (
          <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="h-5 w-5 accent-[rgb(var(--c-accent))]"
              checked={monMateriel}
              onChange={(e) => setMonMateriel(e.target.checked)}
            />
            <span>{t.filtres.monMateriel}</span>
          </label>
        )}
        {filtreActif && (
          <button
            type="button"
            className="mt-2 min-h-12 text-sm font-bold text-accent underline"
            onClick={reinitialiser}
          >
            {t.filtres.reinitialiser}
          </button>
        )}
      </fieldset>

      <p
        className="mb-3 font-titre text-lg font-bold uppercase tracking-wide text-texte/70"
        aria-live="polite"
      >
        {fr.formats.resultats(liste.length)}
      </p>
      {liste.length === 0 ? (
        <p className="carte">{t.aucun}</p>
      ) : (
        <ul className="grid gap-3">
          {liste.map((p) => (
            <li key={p.id}>
              <CartePogramme p={p} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5">
        <button type="button" className="btn-principal" onClick={() => navigate('/programmes/nouveau')}>
          {t.creer}
        </button>
      </div>
    </section>
  );
}
