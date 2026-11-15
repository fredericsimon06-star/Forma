import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ACCESSOIRES_LISTE,
  EQUIPEMENTS,
  LOAD_MODES,
  MOUVEMENTS,
  MUSCLES,
  brouillonExerciceVide,
  loadModeParDefaut,
  type BrouillonExercice,
} from '@/domain/exercices';
import type { Accessoire, Equipment, LoadMode } from '@/domain/types';
import { fr } from '@/i18n/fr';
import { libelleMouvement, libelleMuscle } from '@/i18n/libelles';
import { useBibliotheque } from '@/stores/bibliotheque';
import { EnTete } from '@/ui/EnTete';
import { ChoixMultiple } from '@/ui/Choix';

const lignes = (texte: string) => texte.split('\n');

export function ExerciceForm() {
  const navigate = useNavigate();
  const creer = useBibliotheque((s) => s.creerExercice);
  const [b, setB] = useState<BrouillonExercice>(brouillonExerciceVide);
  const [consignes, setConsignes] = useState('');
  const [erreurs, setErreurs] = useState('');
  const [erreur, setErreur] = useState(false);
  const t = fr.exercices.formulaire;
  const maj = (patch: Partial<BrouillonExercice>) => setB((x) => ({ ...x, ...patch }));
  const basculer = <T extends string>(liste: T[], v: T) =>
    liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v];

  async function enregistrer() {
    setErreur(false);
    try {
      const e = await creer({ ...b, consignes: lignes(consignes), erreurs: lignes(erreurs) });
      navigate(`/programmes/exercices/${e.id}`, { replace: true });
    } catch {
      setErreur(true);
    }
  }

  return (
    <section>
      <EnTete titre={t.titre} />
      <div className="grid gap-4">
        <div>
          <label htmlFor="n-nom" className="etiquette">
            {t.nom}
          </label>
          <input
            id="n-nom"
            className="champ"
            maxLength={80}
            value={b.nom}
            onChange={(e) => maj({ nom: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="n-materiel" className="etiquette">
              {t.materiel}
            </label>
            <select
              id="n-materiel"
              className="champ"
              value={b.equipment}
              onChange={(e) =>
                maj({
                  equipment: e.target.value as Equipment,
                  loadMode: loadModeParDefaut(e.target.value as Equipment),
                })
              }
            >
              {EQUIPEMENTS.map((m) => (
                <option key={m} value={m}>
                  {fr.bibliotheque.materiel[m]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="n-saisie" className="etiquette">
              {t.saisie}
            </label>
            <select
              id="n-saisie"
              className="champ"
              value={b.loadMode}
              onChange={(e) => maj({ loadMode: e.target.value as LoadMode })}
            >
              {LOAD_MODES.map((m) => (
                <option key={m} value={m}>
                  {fr.bibliotheque.loadModes[m]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="n-mouvement" className="etiquette">
            {t.mouvement}
          </label>
          <select
            id="n-mouvement"
            className="champ"
            value={b.mouvement}
            onChange={(e) => maj({ mouvement: e.target.value })}
          >
            {MOUVEMENTS.map((m) => (
              <option key={m} value={m}>
                {libelleMouvement(m)}
              </option>
            ))}
          </select>
        </div>
        <ChoixMultiple
          legende={t.muscles}
          legendeVisible
          nom="muscles"
          colonnes={2}
          valeurs={b.muscles}
          onToggle={(m) => maj({ muscles: basculer(b.muscles, m) })}
          options={MUSCLES.map((m) => ({ valeur: m as string, label: libelleMuscle(m) }))}
        />
        <ChoixMultiple
          legende={t.accessoires}
          legendeVisible
          nom="accessoires"
          colonnes={2}
          valeurs={b.accessoires as string[]}
          onToggle={(a) => maj({ accessoires: basculer(b.accessoires, a as Accessoire) })}
          options={ACCESSOIRES_LISTE.map((a) => ({
            valeur: a as string,
            label: fr.bibliotheque.accessoires[a],
          }))}
        />
        <label className="flex min-h-12 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[rgb(var(--c-accent))]"
            checked={b.unilateral}
            onChange={(e) => maj({ unilateral: e.target.checked })}
          />
          <span>{t.unilateral}</span>
        </label>
        <label className="flex min-h-12 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[rgb(var(--c-accent))]"
            checked={b.impact === 'eleve'}
            onChange={(e) => maj({ impact: e.target.checked ? 'eleve' : 'faible' })}
          />
          <span>{t.impactEleve}</span>
        </label>
        <div>
          <label htmlFor="n-consignes" className="etiquette">
            {t.consignes}
          </label>
          <textarea
            id="n-consignes"
            className="champ min-h-28 py-2"
            value={consignes}
            onChange={(e) => setConsignes(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="n-erreurs" className="etiquette">
            {t.erreurs}
          </label>
          <textarea
            id="n-erreurs"
            className="champ min-h-20 py-2"
            value={erreurs}
            onChange={(e) => setErreurs(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="n-video" className="etiquette">
            {t.video}
          </label>
          <input
            id="n-video"
            type="url"
            inputMode="url"
            className="champ"
            placeholder={fr.exercices.fiche.placeholderVideo}
            value={b.videoUrl}
            onChange={(e) => maj({ videoUrl: e.target.value })}
          />
        </div>
      </div>
      {erreur && (
        <p role="alert" className="carte mt-4 border-danger font-bold text-danger">
          {t.erreur}
        </p>
      )}
      <div className="mt-5 grid gap-2">
        <button type="button" className="btn-principal" onClick={() => void enregistrer()}>
          {t.creer}
        </button>
        <Link to="/programmes/exercices" className="btn-secondaire">
          {t.annuler}
        </Link>
      </div>
    </section>
  );
}
