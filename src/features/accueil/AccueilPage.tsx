import { useNavigate } from 'react-router-dom';
import { useMemo } from 'react';
import { fr } from '@/i18n/fr';
import { useProfil } from '@/stores/profile';
import { useProgrammeActif } from '@/stores/programmeActif';
import { useCatalogue, useProgrammes } from '@/stores/bibliotheque';
import { adapterSeance } from '@/domain/adaptation';
import { EnTete } from '@/ui/EnTete';
import { IconeAujourdhui } from '@/ui/Icones';

export function AujourdhuiPage() {
  const navigate = useNavigate();
  const profil = useProfil((s) => s.profil);
  const { programmeId, date, weekIndex } = useProgrammeActif();
  const catalogue = useCatalogue();
  const programmes = useProgrammes();

  const seanceAdaptee = useMemo(() => {
    if (!profil || !programmeId) return null;
    const prog = programmes.find((p) => p.id === programmeId);
    if (!prog) return null;
    const modele = prog.seances[0]?.items ?? [];
    return adapterSeance(profil, modele, catalogue, { now: new Date(date) });
  }, [profil, programmeId, catalogue, programmes, date]);

  return (
    <section>
      <EnTete titre={fr.aujourdhui.titre} />
      {seanceAdaptee ? (
        <div className="flex flex-col gap-6">
          <div className="carte">
            <h2 className="font-titre text-2xl font-bold uppercase tracking-wide">
              {programmes.find((p) => p.id === programmeId)?.nom}
            </h2>
            <p className="text-lg text-texte/70">
              {fr.aujourdhui.cycle(weekIndex + 1)}
            </p>
            <p className="mt-4 font-titre text-xl font-bold uppercase text-texte/90">
              {fr.aujourdhui.duree}: {seanceAdaptee.dureeEstimeeMin} min
            </p>
          </div>
          <button
            type="button"
            className="btn-principal"
            onClick={() => navigate('/seance')}
          >
            {fr.aujourdhui.lancer}
          </button>
        </div>
      ) : (
        <div className="hero flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-volt text-[rgb(14_26_22)]">
            <IconeAujourdhui width={28} height={28} />
          </span>
          <p className="font-titre text-2xl font-bold uppercase leading-tight tracking-wide">
            {fr.aujourdhui.vide}
          </p>
        </div>
      )}
    </section>
  );
}
