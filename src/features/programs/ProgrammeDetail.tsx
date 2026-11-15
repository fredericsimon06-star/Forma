import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adapterSeance } from '@/domain/adaptation';
import { dureeSeanceMin, materielRequis, musclesSeance, planifierCycle } from '@/domain/programmes';
import type { Exercise, Profile, SeanceProgramme } from '@/domain/types';
import { fr } from '@/i18n/fr';
import { libelleExplication } from '@/i18n/explications';
import { useBibliotheque, useCatalogue, useProgrammes } from '@/stores/bibliotheque';
import { useProfil } from '@/stores/profile';
import { EnTete } from '@/ui/EnTete';
import { PastilleMateriel } from '@/ui/PastilleMateriel';

type Catalogue = Record<string, Exercise>;

function LigneExercice({
  exerciseId,
  series,
  repsMin,
  repsMax,
  reposS,
  bloc,
  origine,
  catalogue,
}: {
  exerciseId: string;
  series: number;
  repsMin: number;
  repsMax: number;
  reposS: number;
  bloc?: 'superset' | 'circuit' | 'finisher';
  origine?: string;
  catalogue: Catalogue;
}) {
  const e = catalogue[exerciseId];
  if (!e) return null;
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Link
          to={`/programmes/exercices/${e.id}`}
          className="font-titre text-xl font-bold uppercase leading-tight tracking-wide underline-offset-4 hover:underline"
        >
          {e.nom}
        </Link>
        <PastilleMateriel equipment={e.equipment} />
        {bloc && (
          <span className="rounded-full border border-texte/30 px-2 font-titre text-sm font-bold uppercase">
            {fr.blocs[bloc]}
          </span>
        )}
      </div>
      <p className="text-sm text-texte/80">
        {fr.formats.prescription(series, repsMin, repsMax, e.loadMode === 'duree')} ·{' '}
        {fr.formats.repos(reposS)}
        {origine && catalogue[origine] ? ` · ${fr.programmes.detail.remplace(catalogue[origine]!.nom)}` : ''}
      </p>
    </li>
  );
}

function CarteSeance({
  seance,
  profil,
  catalogue,
}: {
  seance: SeanceProgramme;
  profil?: Profile;
  catalogue: Catalogue;
}) {
  const [details, setDetails] = useState(false);
  const adaptee = profil ? adapterSeance(profil, seance.items, catalogue) : undefined;
  const items = adaptee ? adaptee.items : seance.items;
  const duree = adaptee ? adaptee.dureeEstimeeMin : dureeSeanceMin(seance, catalogue);
  const muscles = musclesSeance(seance, catalogue).map(
    (m) => fr.bibliotheque.muscles[m as keyof typeof fr.bibliotheque.muscles] ?? m,
  );
  const nom = (id: string) => catalogue[id]?.nom ?? id;
  const idDetails = `details-${seance.id}`;
  return (
    <li className="carte">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h3 className="font-titre text-2xl font-extrabold uppercase leading-none">{seance.nom}</h3>
        <span className="font-titre text-lg font-bold">{fr.formats.duree(duree, duree)}</span>
      </div>
      <p className="mb-2 text-sm text-texte/70">{muscles.join(', ')}</p>
      {adaptee && (
        <div className="mb-2">
          <button
            type="button"
            aria-expanded={details}
            aria-controls={idDetails}
            onClick={() => setDetails((d) => !d)}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-volt px-3 font-titre text-base font-bold uppercase tracking-wide text-[rgb(14_26_22)]"
          >
            {fr.adaptation.badge}
            <span className="underline">
              {details ? fr.programmes.detail.masquerDetails : fr.programmes.detail.voirDetails}
            </span>
          </button>
          <div id={idDetails} hidden={!details} className="mt-2 rounded-xl bg-texte/5 p-3 text-sm">
            {adaptee.explications.length === 0 ? (
              <p>{fr.adaptation.standard}</p>
            ) : (
              <ul className="list-disc pl-5">
                {adaptee.explications.map((e, i) => (
                  <li key={i}>{libelleExplication(e, nom)}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      <ul className="divide-y divide-texte/10">
        {items.map((i, k) => (
          <LigneExercice
            key={`${i.exerciseId}-${k}`}
            {...i}
            origine={
              'exerciseOrigineId' in i ? (i as { exerciseOrigineId?: string }).exerciseOrigineId : undefined
            }
            catalogue={catalogue}
          />
        ))}
      </ul>
    </li>
  );
}

export function ProgrammeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const programmes = useProgrammes();
  const catalogue = useCatalogue();
  const profil = useProfil((s) => s.profil);
  const { dupliquerProgramme, supprimerProgramme } = useBibliotheque.getState();
  const programme = programmes.find((p) => p.id === id);
  const [jours, setJours] = useState<number | undefined>(undefined);
  const [confirmer, setConfirmer] = useState(false);
  const t = fr.programmes.detail;

  if (!programme) {
    return (
      <section>
        <EnTete titre={fr.programmes.titre} />
        <p className="carte mb-4">{t.introuvable}</p>
        <Link to="/programmes" className="btn-secondaire">
          {t.retour}
        </Link>
      </section>
    );
  }

  const joursChoisis = Math.min(
    programme.joursMax,
    Math.max(programme.joursMin, jours ?? programme.joursMin),
  );
  const cycle = planifierCycle(programme, joursChoisis);
  const materiel = materielRequis(programme, catalogue);
  const plages: number[] = Array.from(
    { length: programme.joursMax - programme.joursMin + 1 },
    (_, i) => programme.joursMin + i,
  );

  async function dupliquer() {
    const copie = await dupliquerProgramme(programme!);
    navigate(`/programmes/${copie.id}/modifier`);
  }
  async function supprimer() {
    await supprimerProgramme(programme!.id);
    navigate('/programmes', { replace: true });
  }

  return (
    <section>
      <Link
        to="/programmes"
        className="mb-3 inline-flex min-h-12 items-center text-sm font-bold text-accent underline"
      >
        ← {t.retour}
      </Link>
      <EnTete titre={programme.nom}>
        <p className="mt-3 text-texte/80">{programme.description}</p>
      </EnTete>

      <div className="hero mb-4">
        <p className="font-titre text-2xl font-extrabold uppercase italic leading-none text-volt">
          {t.cycle}
        </p>
        <p className="mt-1 text-sm text-sur-encre/80">{t.cycleAide}</p>
        {plages.length > 1 && (
          <fieldset className="mt-3">
            <legend className="mb-1 font-titre text-base font-bold uppercase tracking-wide">{t.jours}</legend>
            <div className="flex gap-2">
              {plages.map((j) => (
                <label key={j} className="block">
                  <input
                    type="radio"
                    name="jours"
                    className="peer sr-only"
                    checked={joursChoisis === j}
                    onChange={() => setJours(j)}
                  />
                  <span className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 border-sur-encre/40 px-3 font-titre text-xl font-bold peer-checked:border-volt peer-checked:bg-volt peer-checked:text-[rgb(14_26_22)] peer-focus-visible:ring-2 peer-focus-visible:ring-volt">
                    {j}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <ol className="mt-3 grid gap-1">
          {cycle.map((semaine, w) => (
            <li key={w} className="flex items-center gap-2 text-sm">
              <span className="w-24 shrink-0 font-titre text-base font-bold uppercase">
                {t.semaine(w + 1)}
              </span>
              <span className="flex flex-wrap gap-1">
                {semaine.map((s, d) => (
                  <span key={d} className="rounded-md bg-sur-encre/15 px-2 py-0.5 font-titre font-bold">
                    {s.id}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <p className="etiquette">{t.materiel}</p>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {materiel.materiel.map((m) => (
          <PastilleMateriel key={m} equipment={m} />
        ))}
        {materiel.accessoires.map((a) => (
          <span
            key={a}
            className="inline-flex items-center rounded-full border border-texte/30 px-2 py-0.5 font-titre text-sm font-bold uppercase"
          >
            {fr.bibliotheque.accessoires[a]}
          </span>
        ))}
      </div>

      <h2 className="mb-3 font-titre text-3xl font-extrabold uppercase italic">{t.seances}</h2>
      <ul className="mb-5 grid gap-3">
        {programme.seances.map((s) => (
          <CarteSeance key={s.id} seance={s} profil={profil} catalogue={catalogue} />
        ))}
      </ul>

      <div className="grid gap-2">
        {programme.personnalise ? (
          <>
            <Link to={`/programmes/${programme.id}/modifier`} className="btn-principal">
              {t.modifier}
            </Link>
            {confirmer ? (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-secondaire" onClick={() => setConfirmer(false)}>
                  {t.annuler}
                </button>
                <button
                  type="button"
                  className="btn-secondaire border-danger text-danger"
                  onClick={() => void supprimer()}
                >
                  {t.confirmerSuppression}
                </button>
              </div>
            ) : (
              <button type="button" className="btn-secondaire" onClick={() => setConfirmer(true)}>
                {t.supprimer}
              </button>
            )}
          </>
        ) : (
          <button type="button" className="btn-principal" onClick={() => void dupliquer()}>
            {t.dupliquer}
          </button>
        )}
      </div>
    </section>
  );
}
