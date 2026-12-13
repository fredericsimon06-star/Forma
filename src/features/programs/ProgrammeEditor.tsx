import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import {
  ajouterItem,
  ajouterSeance,
  deplacer,
  modifierItem,
  modifierSeance,
  remplacerExercice,
  supprimerItem,
  supprimerSeance,
} from '@/domain/editeur';
import { nouvelId } from '@/domain/exercices';
import { NIVEAUX, OBJECTIFS } from '@/domain/onboarding';
import { genererProgrammeAvecExercices, type Catalogue } from '@/domain/programmes';
import type { Exercise, Level, Objectif, Programme, SessionTemplateItem } from '@/domain/types';
import type { Disponibilite } from '@/domain/disponibilite';
import { fr } from '@/i18n/fr';
import { useBibliotheque, useCatalogue } from '@/stores/bibliotheque';
import { useProfil } from '@/stores/profile';
import { EnTete } from '@/ui/EnTete';
import { LigneEditable } from './LigneEditable';
import { SelecteurExercice } from './SelecteurExercice';

const nouveauProgramme = (): Programme => ({
  id: nouvelId('perso'),
  nom: '',
  description: '',
  objectifs: ['remise_en_forme'],
  niveaux: ['intermediaire'],
  joursMin: 3,
  joursMax: 3,
  seances: [{ id: 'A', nom: 'Séance A', items: [] }],
  personnalise: true,
});

/**
 * Crée un nouveau programme avec des exercices générés automatiquement
 * basé sur l'objectif, le niveau et le matériel choisis.
 */
function nouveauProgrammeAVecExercices(
  objectif: Objectif,
  niveau: Level,
  jours: number,
  materiel: Disponibilite,
  catalogue: Catalogue,
): Programme {
  return genererProgrammeAvecExercices(objectif, niveau, jours, materiel, catalogue);
}

function Formulaire({ initial, nouveau }: { initial: Programme; nouveau: boolean }) {
  const navigate = useNavigate();
  const catalogue = useCatalogue();
  const enregistrer = useBibliotheque((s) => s.enregistrerProgramme);
  const profil = useProfil((s) => s.profil);
  const [p, setP] = useState<Programme>(initial);
  const [jours, setJours] = useState(initial.joursMin);
  const [s, setS] = useState(0);
  const [selecteur, setSelecteur] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirmerGeneration, setConfirmerGeneration] = useState(false);
  const t = fr.programmes.editeur;
  const seance = p.seances[s] ?? p.seances[0]!;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const majItems = (items: SessionTemplateItem[]) => setP((x) => modifierSeance(x, s, { items }));
  const surFinGlisse = (e: DragEndEvent) => {
    if (e.over) majItems(deplacer(seance.items, Number(e.active.id), Number(e.over.id)));
  };

  async function sauver() {
    if (p.nom.trim().length < 2) return setErreur(t.erreurNom);
    if (p.seances.some((x) => x.items.length === 0)) return setErreur(t.erreurSeanceVide);
    setErreur(null);
    try {
      const saved = await enregistrer({ ...p, joursMin: jours, joursMax: jours });
      navigate(`/programmes/${saved.id}`, { replace: true });
    } catch {
      setErreur(t.erreurGenerique);
    }
  }

  async function genererAutomatiquement() {
    try {
      if (!profil) {
        setErreur(t.erreurProfilManquant);
        return;
      }
      const materiel: Disponibilite = {
        materiel: profil.materiel.length > 0 ? profil.materiel : ['poids_du_corps'] as const,
        accessoires: profil.accessoires,
      };
      const nouveauProg = nouveauProgrammeAVecExercices(
        p.objectifs[0]!,
        p.niveaux[0]!,
        jours,
        materiel,
        catalogue
      );
      setP(nouveauProg);
      setS(0);
      setErreur(null);
    } catch (e) {
      setErreur(t.erreurGenerique);
    }
  }

  return (
    <section>
      <EnTete titre={nouveau ? t.titreNouveau : t.titreModifier} />

      <div className="mb-5 grid gap-3">
        <div>
          <label htmlFor="p-nom" className="etiquette">
            {t.nom}
          </label>
          <input
            id="p-nom"
            className="champ"
            maxLength={60}
            value={p.nom}
            placeholder={t.nomParDefaut}
            onChange={(e) => setP({ ...p, nom: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="p-desc" className="etiquette">
            {t.description}
          </label>
          <textarea
            id="p-desc"
            className="champ min-h-20 py-2"
            maxLength={400}
            value={p.description}
            onChange={(e) => setP({ ...p, description: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <label htmlFor="p-objectif" className="etiquette">
              {t.objectif}
            </label>
            <select
              id="p-objectif"
              className="champ"
              value={p.objectifs[0]}
              onChange={(e) => setP({ ...p, objectifs: [e.target.value as Objectif] })}
            >
              {OBJECTIFS.map((o) => (
                <option key={o} value={o}>
                  {fr.objectifs[o]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="p-niveau" className="etiquette">
              {t.niveau}
            </label>
            <select
              id="p-niveau"
              className="champ"
              value={p.niveaux[0]}
              onChange={(e) => setP({ ...p, niveaux: [e.target.value as Level] })}
            >
              {NIVEAUX.map((n) => (
                <option key={n} value={n}>
                  {fr.niveaux[n]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="p-jours" className="etiquette">
              {t.jours}
            </label>
            <select
              id="p-jours"
              className="champ"
              value={jours}
              onChange={(e) => setJours(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <h2 className="mb-2 font-titre text-3xl font-extrabold uppercase italic">{t.seances}</h2>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label={t.seances}>
        {p.seances.map((x, i) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={i === s}
            onClick={() => {
              setS(i);
              setSelecteur(false);
            }}
            className={`min-h-12 min-w-12 rounded-xl border-2 px-3 font-titre text-xl font-bold uppercase ${i === s ? 'border-bouton bg-bouton text-bouton-texte' : 'border-texte/15'}`}
          >
            {x.id}
          </button>
        ))}
        {p.seances.length < 7 && (
          <button
            type="button"
            className="min-h-12 rounded-xl border-2 border-dashed border-texte/40 px-3 font-titre text-lg font-bold uppercase"
            onClick={() => {
              setP(ajouterSeance(p));
              setS(p.seances.length);
              setSelecteur(false);
            }}
          >
            + {t.ajouterSeance}
          </button>
        )}
      </div>

      <div className="mb-3">
        <label htmlFor="s-nom" className="etiquette">
          {t.nomSeance}
        </label>
        <input
          id="s-nom"
          className="champ"
          maxLength={60}
          value={seance.nom}
          onChange={(e) => setP(modifierSeance(p, s, { nom: e.target.value }))}
        />
      </div>

      {seance.items.length === 0 ? (
        <p className="carte mb-2">{t.aucunExercice}</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={surFinGlisse}>
          <SortableContext
            items={seance.items.map((_, i) => String(i))}
            strategy={verticalListSortingStrategy}
          >
            <ul>
              {seance.items.map((item, i) => (
                <LigneEditable
                  key={`${s}-${i}-${item.exerciseId}`}
                  index={i}
                  total={seance.items.length}
                  item={item}
                  exercise={catalogue[item.exerciseId]}
                  catalogue={catalogue}
                  onChange={(patch) => majItems(modifierItem(seance.items, i, patch))}
                  onDeplacer={(vers) => majItems(deplacer(seance.items, i, vers))}
                  onRetirer={() => majItems(supprimerItem(seance.items, i))}
                  onRemplacer={(id) => majItems(remplacerExercice(seance.items, i, id))}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {selecteur ? (
        <SelecteurExercice
          catalogue={catalogue}
          onFermer={() => setSelecteur(false)}
          onChoisir={(e: Exercise) => majItems(ajouterItem(seance.items, e))}
        />
      ) : (
        <button type="button" className="btn-secondaire" onClick={() => setSelecteur(true)}>
          {t.ajouterExercice}
        </button>
      )}
      <p className="mt-2 text-sm text-texte/70">{t.chrono}</p>

      {p.seances.length > 1 && (
        <button
          type="button"
          className="mt-3 min-h-12 text-sm font-bold text-danger underline"
          onClick={() => {
            setP(supprimerSeance(p, s));
            setS(0);
            setSelecteur(false);
          }}
        >
          {t.supprimerSeance}
        </button>
      )}

      {erreur && (
        <p role="alert" className="carte mt-4 border-danger font-bold text-danger">
          {erreur}
        </p>
      )}
      <div className="mt-5 grid gap-2">
        {confirmerGeneration && (
          <div className="carte mb-3 p-4">
            <p>{t.genererAutoConfirmer}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="btn-principal"
                onClick={async () => {
                  await genererAutomatiquement();
                  setConfirmerGeneration(false);
                }}
              >
                {t.genererAuto}
              </button>
              <button type="button" className="btn-secondaire" onClick={() => setConfirmerGeneration(false)}>
                {t.annuler}
              </button>
            </div>
          </div>
        )}
        {!confirmerGeneration && (
          <button
            type="button"
            className="btn-secondaire"
            onClick={() => setConfirmerGeneration(true)}
            disabled={!nouveau}
          >
            {t.genererAuto}
          </button>
        )}
        <button type="button" className="btn-principal" onClick={() => void sauver()}>
          {t.enregistrer}
        </button>
        <Link to={nouveau ? '/programmes' : `/programmes/${initial.id}`} className="btn-secondaire">
          {t.annuler}
        </Link>
      </div>
    </section>
  );
}

/** Création d'un programme (`/programmes/nouveau`) ou modification d'un programme personnalisé (`/programmes/:id/modifier`). */
export function ProgrammeEditor() {
  const { id } = useParams();
  const existant = useBibliotheque((s) => s.programmesPerso.find((p) => p.id === id));
  const [vierge] = useState(nouveauProgramme);
  if (id && !existant) {
    return (
      <section>
        <EnTete titre={fr.programmes.titre} />
        <p className="carte mb-4">{fr.programmes.detail.introuvable}</p>
        <Link to="/programmes" className="btn-secondaire">
          {fr.programmes.detail.retour}
        </Link>
      </section>
    );
  }
  return <Formulaire initial={existant ?? vierge} nouveau={!existant} />;
}
