import { Navigate, useNavigate } from 'react-router-dom';
import { fr } from '@/i18n/fr';
import { useProfil } from '@/stores/profile';
import { useProgrammeActif } from '@/stores/programmeActif';
import { useCatalogue, useProgrammes } from '@/stores/bibliotheque';
import { useSeanceEnCours } from '@/stores/seance';
import { adapterSeance } from '@/domain/adaptation';
import { EnTete } from '@/ui/EnTete';
import { IconeSeance } from '@/ui/Icones';
import { AnimationExercice } from '@/ui/AnimationExercice';

export function SeancePage() {
  const navigate = useNavigate();
  const profil = useProfil((s) => s.profil);
  const { programmeId, date } = useProgrammeActif();
  const catalogue = useCatalogue();
  const programmes = useProgrammes();
  const { actif, items, templateItems, demarrerSeance, mettreAJourSet, ajouterSerie, supprimerSerie, terminerSeance, annulerSeance } = useSeanceEnCours();

  if (!profil) return <Navigate to="/bienvenue" replace />;

  const prog = programmes.find((p) => p.id === programmeId);
  const modele = prog?.seances[0]?.items ?? [];
  const seanceAdaptee = adapterSeance(profil, modele, catalogue, { now: new Date(date) });

  const handleDemarrer = () => {
    if (prog && prog.seances[0]) {
      demarrerSeance(prog.seances[0].id, seanceAdaptee.items);
    }
  };

  const handleTerminer = async () => {
    await terminerSeance();
    navigate('/');
  };

  if (!actif) {
    return (
      <section>
        <EnTete titre={fr.seance.titre} />
        <div className="flex flex-col gap-6">
          <div className="hero flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-volt text-[rgb(14_26_22)]">
              <IconeSeance width={28} height={28} />
            </span>
            <p className="font-titre text-2xl font-bold uppercase leading-tight tracking-wide">
              {fr.pages.seance.vide}
            </p>
          </div>
          {prog && (
            <button type="button" className="btn-principal" onClick={handleDemarrer}>
              {fr.aujourdhui.lancer}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <EnTete titre={fr.seance.titre} />

      {items.map((item, exIdx) => {
        const exInfo = catalogue[item.exerciseId];
        // Déterminer si c'est l'exercice actif (premier avec une série non faite)
        const estActif = item.sets.some((s) => !s.done);
        return (
          <div key={item.exerciseId + exIdx} className="carte flex flex-col gap-4">
            <h3 className="font-titre text-xl font-bold uppercase tracking-wide">
              {exInfo?.nom ?? item.exerciseId}
            </h3>
            {estActif && exInfo?.gifUrl && (
              <AnimationExercice gifUrl={exInfo.gifUrl} nom={exInfo.nom} />
            )}
            <div className="flex flex-col gap-2">
              {item.sets.map((set, setIdx) => (
                <div key={setIdx} className="flex items-center gap-2 bg-texte/5 p-2 rounded-forma">
                  <span className="font-titre font-bold uppercase text-sm w-20">
                    {fr.seance.set(setIdx + 1, item.sets.length)}
                  </span>
                  <div className="flex items-center gap-1">
                    <label className="text-xs uppercase">{fr.seance.reps}</label>
                    <input
                      type="number"
                      value={set.reps ?? ''}
                      onChange={(e) => mettreAJourSet(exIdx, setIdx, { reps: Number(e.target.value) })}
                      className="w-16 rounded border border-texte/20 p-1 text-center font-titre text-lg"
                    />
                  </div>
                  {exInfo?.loadMode !== 'reps_seules' && (
                    <div className="flex items-center gap-1">
                      <label className="text-xs uppercase">{fr.seance.charge}</label>
                      <input
                        type="number"
                        step="0.5"
                        value={set.chargeKg ?? ''}
                        onChange={(e) => mettreAJourSet(exIdx, setIdx, { chargeKg: Number(e.target.value) })}
                        className="w-16 rounded border border-texte/20 p-1 text-center font-titre text-lg"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    aria-pressed={set.done}
                    onClick={() => mettreAJourSet(exIdx, setIdx, { done: !set.done })}
                    className={`ml-auto min-h-10 px-4 rounded-forma font-titre font-bold uppercase ${
                      set.done ? 'bg-volt text-[rgb(14_26_22)]' : 'border border-texte/20'
                    }`}
                  >
                    {set.done ? fr.seance.fait : fr.seance.faire}
                  </button>
                  <button
                    type="button"
                    onClick={() => supprimerSerie(exIdx, setIdx)}
                    className="text-texte/50 hover:text-danger p-1"
                    title={fr.seance.supprimerSerie}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center mt-2">
              <button
                type="button"
                onClick={() => ajouterSerie(exIdx)}
                className="text-sm font-titre uppercase underline text-texte/80"
              >
                + {fr.seance.ajouterSerie}
              </button>
              <span className="text-xs text-texte/60">
                Repos : {templateItems[exIdx]?.reposS ?? 90} s
              </span>
            </div>
          </div>
        );
      })}

      <div className="flex gap-4 mt-4">
        <button type="button" className="btn-principal flex-1" onClick={handleTerminer}>
          {fr.seance.terminer}
        </button>
        <button type="button" className="btn-secondaire px-4" onClick={annulerSeance}>
          {fr.seance.annuler}
        </button>
      </div>
    </section>
  );
}
