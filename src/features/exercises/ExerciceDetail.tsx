import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FicheInvalideError } from '@/data/bibliotheque';
import type { Exercise } from '@/domain/types';
import { fr } from '@/i18n/fr';
import { libelleMouvement, libelleMuscle } from '@/i18n/libelles';
import { ExerciceUtiliseError, useBibliotheque, useCatalogue } from '@/stores/bibliotheque';
import { EnTete } from '@/ui/EnTete';
import { PastilleMateriel } from '@/ui/PastilleMateriel';
import { AnimationExercice } from '@/ui/AnimationExercice';

const TYPES = ['plusFacile', 'plusDifficile', 'confortArticulaire', 'sansImpact'] as const;

export function ExerciceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const catalogue = useCatalogue();
  const fiche = useBibliotheque((s) => (id ? s.fiches[id] : undefined));
  const { sauverFiche, supprimerExercice } = useBibliotheque.getState();
  const e: Exercise | undefined = id ? catalogue[id] : undefined;
  const [video, setVideo] = useState(fiche?.videoUrl ?? '');
  const [note, setNote] = useState(fiche?.note ?? '');
  const [message, setMessage] = useState<{ type: 'ok' | 'erreur'; texte: string } | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const t = fr.exercices.fiche;

  if (!e) {
    return (
      <section>
        <EnTete titre={fr.exercices.titre} />
        <p className="carte mb-4">{t.introuvable}</p>
        <Link to="/programmes/exercices" className="btn-secondaire">
          {t.retour}
        </Link>
      </section>
    );
  }

  async function enregistrer() {
    try {
      await sauverFiche({ exerciseId: e!.id, note, videoUrl: video });
      setMessage({ type: 'ok', texte: t.enregistre });
    } catch (err) {
      const champ = err instanceof FicheInvalideError ? err.champ : 'videoUrl';
      setMessage({ type: 'erreur', texte: champ === 'note' ? t.erreurNote : t.erreurVideo });
    }
  }
  async function supprimer() {
    try {
      await supprimerExercice(e!.id);
      navigate('/programmes/exercices', { replace: true });
    } catch (err) {
      setConfirmer(false);
      setMessage({
        type: 'erreur',
        texte: err instanceof ExerciceUtiliseError ? t.utilise(err.programmes.join(', ')) : fr.commun.erreur,
      });
    }
  }

  const variantes = TYPES.map((type) => ({
    type,
    exos: (e.variantes[type] ?? []).map((v) => catalogue[v]).filter((x): x is Exercise => x !== undefined),
  })).filter((v) => v.exos.length > 0);

  return (
    <section>
      <Link
        to="/programmes/exercices"
        className="mb-3 inline-flex min-h-12 items-center text-sm font-bold text-accent underline"
      >
        ← {t.retour}
      </Link>
      <EnTete titre={e.nom}>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <PastilleMateriel equipment={e.equipment} />
          {(e.accessoires ?? []).map((a) => (
            <span
              key={a}
              className="inline-flex rounded-full border border-texte/30 px-2 py-0.5 font-titre text-sm font-bold uppercase"
            >
              {fr.bibliotheque.accessoires[a]}
            </span>
          ))}
          <span className="rounded-full bg-texte/10 px-2 py-0.5 font-titre text-sm font-bold uppercase">
            {t.impact[e.impact]}
          </span>
          {e.unilateral && (
            <span className="rounded-full bg-texte/10 px-2 py-0.5 font-titre text-sm font-bold uppercase">
              {t.unilateral}
            </span>
          )}
        </div>
      </EnTete>

      <dl className="carte mb-4 grid gap-2">
        <div>
          <dt className="etiquette">{t.muscles}</dt>
          <dd className="font-bold">{e.muscles.map(libelleMuscle).join(', ')}</dd>
        </div>
        <div>
          <dt className="etiquette">{t.mouvement}</dt>
          <dd className="font-bold">{libelleMouvement(e.mouvement)}</dd>
        </div>
        <div>
          <dt className="etiquette">{t.saisie}</dt>
          <dd className="font-bold">{fr.bibliotheque.loadModes[e.loadMode]}</dd>
        </div>
      </dl>

      {e.consignes.length > 0 && (
        <>
          <h2 className="mb-2 font-titre text-3xl font-extrabold uppercase italic">{t.consignes}</h2>
          <ol className="carte mb-4 list-decimal space-y-1 pl-9">
            {e.consignes.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
        </>
      )}
      {e.erreurs.length > 0 && (
        <>
          <h2 className="mb-2 font-titre text-3xl font-extrabold uppercase italic">{t.erreurs}</h2>
          <ul className="carte mb-4 list-disc space-y-1 pl-9">
            {e.erreurs.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </>
      )}
      {e.gifUrl && <AnimationExercice gifUrl={e.gifUrl} nom={e.nom} />}

      {variantes.length > 0 && (
        <>
          <h2 className="mb-2 font-titre text-3xl font-extrabold uppercase italic">{t.variantes}</h2>
          <div className="carte mb-4 grid gap-3">
            {variantes.map(({ type, exos }) => (
              <div key={type}>
                <p className="etiquette">{t.variantesTypes[type]}</p>
                <ul className="flex flex-wrap gap-2">
                  {exos.map((v) => (
                    <li key={v.id}>
                      <Link
                        to={`/programmes/exercices/${v.id}`}
                        className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-texte/15 px-3 font-titre text-lg font-bold uppercase"
                      >
                        {v.nom}
                        <PastilleMateriel equipment={v.equipment} court />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="mb-2 font-titre text-3xl font-extrabold uppercase italic">{t.video}</h2>
      <div className="carte mb-4">
        {e.videoUrl ? (
          <a href={e.videoUrl} target="_blank" rel="noopener noreferrer" className="btn-secondaire mb-3">
            {t.voirVideo}
          </a>
        ) : (
          <p className="mb-3 text-sm text-texte/70">{t.aucuneVideo}</p>
        )}
        <label htmlFor="ex-video" className="etiquette">
          {t.lienVideo}
        </label>
        <input
          id="ex-video"
          type="url"
          inputMode="url"
          className="champ mb-3"
          placeholder={t.placeholderVideo}
          value={video}
          onChange={(ev) => setVideo(ev.target.value)}
        />
        <label htmlFor="ex-note" className="etiquette">
          {t.note}
        </label>
        <textarea
          id="ex-note"
          className="champ mb-3 min-h-24 py-2"
          placeholder={t.placeholderNote}
          value={note}
          onChange={(ev) => setNote(ev.target.value)}
        />
        <button type="button" className="btn-principal" onClick={() => void enregistrer()}>
          {t.enregistrer}
        </button>
        {message && (
          <p
            role={message.type === 'erreur' ? 'alert' : 'status'}
            className={`mt-3 font-bold ${message.type === 'erreur' ? 'text-danger' : 'text-accent'}`}
          >
            {message.texte}
          </p>
        )}
      </div>

      {e.personnalise &&
        (confirmer ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-secondaire" onClick={() => setConfirmer(false)}>
              {t.annuler}
            </button>
            <button
              type="button"
              className="btn-secondaire border-danger text-danger"
              onClick={() => void supprimer()}
            >
              {t.confirmer}
            </button>
          </div>
        ) : (
          <button type="button" className="btn-secondaire" onClick={() => setConfirmer(true)}>
            {t.supprimer}
          </button>
        ))}
    </section>
  );
}
