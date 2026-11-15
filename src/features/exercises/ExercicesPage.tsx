import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EQUIPEMENTS, MOUVEMENTS, MUSCLES } from '@/domain/exercices';
import { rechercherExercices } from '@/domain/recherche';
import type { Equipment } from '@/domain/types';
import { fr } from '@/i18n/fr';
import { libelleMouvement, libelleMuscle, libellesExercice } from '@/i18n/libelles';
import { useCatalogue } from '@/stores/bibliotheque';
import { useProfil } from '@/stores/profile';
import { EnTete } from '@/ui/EnTete';
import { IconeRecherche } from '@/ui/Icones';
import { PastilleMateriel } from '@/ui/PastilleMateriel';
import { SousNavigation } from '@/ui/SousNavigation';

export function ExercicesPage() {
  const navigate = useNavigate();
  const catalogue = useCatalogue();
  const profil = useProfil((s) => s.profil);
  const [texte, setTexte] = useState('');
  const [equipment, setEquipment] = useState<Equipment | ''>('');
  const [muscle, setMuscle] = useState('');
  const [mouvement, setMouvement] = useState('');
  const [monMateriel, setMonMateriel] = useState(false);
  const t = fr.exercices;

  const liste = rechercherExercices(
    Object.values(catalogue),
    {
      texte,
      ...(equipment ? { equipment } : {}),
      ...(muscle ? { muscle } : {}),
      ...(mouvement ? { mouvement } : {}),
      ...(monMateriel && profil
        ? { disponibles: { materiel: profil.materiel, accessoires: profil.accessoires } }
        : {}),
    },
    libellesExercice,
  );

  return (
    <section>
      <EnTete titre={t.titre} />
      <SousNavigation />

      <div className="carte mb-4">
        <label htmlFor="ex-recherche" className="etiquette">
          {t.rechercher}
        </label>
        <div className="relative mb-3">
          <IconeRecherche
            className="pointer-events-none absolute left-3 top-3.5 text-texte/60"
            width={20}
            height={20}
          />
          <input
            id="ex-recherche"
            type="search"
            className="champ pl-10"
            placeholder={t.placeholder}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="ex-materiel" className="etiquette">
              {t.filtres.materiel}
            </label>
            <select
              id="ex-materiel"
              className="champ px-2"
              value={equipment}
              onChange={(e) => setEquipment(e.target.value as Equipment | '')}
            >
              <option value="">{t.filtres.tous}</option>
              {EQUIPEMENTS.map((m) => (
                <option key={m} value={m}>
                  {fr.bibliotheque.materiel[m]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ex-muscle" className="etiquette">
              {t.filtres.muscle}
            </label>
            <select
              id="ex-muscle"
              className="champ px-2"
              value={muscle}
              onChange={(e) => setMuscle(e.target.value)}
            >
              <option value="">{t.filtres.tous}</option>
              {MUSCLES.map((m) => (
                <option key={m} value={m}>
                  {libelleMuscle(m)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ex-mouvement" className="etiquette">
              {t.filtres.mouvement}
            </label>
            <select
              id="ex-mouvement"
              className="champ px-2"
              value={mouvement}
              onChange={(e) => setMouvement(e.target.value)}
            >
              <option value="">{t.filtres.tous}</option>
              {MOUVEMENTS.map((m) => (
                <option key={m} value={m}>
                  {libelleMouvement(m)}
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
      </div>

      <p
        className="mb-3 font-titre text-lg font-bold uppercase tracking-wide text-texte/70"
        aria-live="polite"
      >
        {fr.formats.resultats(liste.length)}
      </p>
      {liste.length === 0 ? (
        <p className="carte">{t.aucun}</p>
      ) : (
        <ul className="grid gap-2">
          {liste.map((e) => (
            <li key={e.id}>
              <Link
                to={`/programmes/exercices/${e.id}`}
                className="carte flex items-center justify-between gap-2 transition-transform duration-200 active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <p className="font-titre text-xl font-bold uppercase leading-tight">{e.nom}</p>
                  <p className="text-sm text-texte/70">{e.muscles.map(libelleMuscle).join(', ')}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <PastilleMateriel equipment={e.equipment} />
                  {e.personnalise && (
                    <span className="font-titre text-sm font-bold uppercase text-accent">{t.perso}</span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5">
        <button
          type="button"
          className="btn-principal"
          onClick={() => navigate('/programmes/exercices/nouveau')}
        >
          {t.creer}
        </button>
      </div>
    </section>
  );
}
