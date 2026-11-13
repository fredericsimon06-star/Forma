import { fr } from '@/i18n/fr';
import { ChoixMultiple, ChoixUnique } from '@/ui/Choix';
import {
  ACCESSOIRES,
  DUREES,
  MATERIELS,
  NIVEAUX,
  OBJECTIFS,
  PARQ_CLES,
  SEANCES,
  anneeValide,
  parqAlerte,
  programmeRecommande,
  type Brouillon,
} from '@/domain/onboarding';
import type { Accessoire, Equipment } from '@/domain/types';

export interface EtapeProps {
  b: Brouillon;
  maj: (patch: Partial<Brouillon>) => void;
}

const titre = 'mb-5 text-4xl';

export function EtapeObjectif({ b, maj }: EtapeProps) {
  const t = fr.onboarding.objectif;
  return (
    <section>
      <h1 className={titre}>{t.titre}</h1>
      <ChoixUnique
        legende={t.titre}
        nom="objectif"
        valeur={b.objectif}
        onChange={(objectif) => maj({ objectif })}
        options={OBJECTIFS.map((o) => ({ valeur: o, label: t.options[o] }))}
      />
    </section>
  );
}

export function EtapeNiveau({ b, maj }: EtapeProps) {
  const t = fr.onboarding.niveau;
  return (
    <section>
      <h1 className={titre}>{t.titre}</h1>
      <ChoixUnique
        legende={t.titre}
        nom="niveau"
        valeur={b.level}
        onChange={(level) => maj({ level })}
        options={NIVEAUX.map((n) => ({ valeur: n, ...t.options[n] }))}
      />
    </section>
  );
}

export function EtapeMateriel({ b, maj }: EtapeProps) {
  const t = fr.onboarding.materiel;
  const options = [...MATERIELS, ...ACCESSOIRES].map((m) => ({ valeur: m, label: t.options[m] }));
  const choisis = [...b.materiel, ...b.accessoires];
  const basculer = (v: Equipment | Accessoire) => {
    if ((MATERIELS as readonly string[]).includes(v)) {
      const m = v as Equipment;
      maj({ materiel: b.materiel.includes(m) ? b.materiel.filter((x) => x !== m) : [...b.materiel, m] });
    } else {
      const a = v as Accessoire;
      maj({
        accessoires: b.accessoires.includes(a) ? b.accessoires.filter((x) => x !== a) : [...b.accessoires, a],
      });
    }
  };
  return (
    <section>
      <h1 className={titre}>{t.titre}</h1>
      <p className="mb-4 text-texte/70">{t.aide}</p>
      <ChoixMultiple
        legende={t.titre}
        nom="materiel"
        valeurs={choisis}
        onToggle={basculer}
        options={options}
      />
    </section>
  );
}

export function EtapeProfil({ b, maj }: EtapeProps) {
  const t = fr.onboarding.profil;
  const erreur =
    b.anneeNaissance !== undefined && String(b.anneeNaissance).length === 4 && !anneeValide(b.anneeNaissance);
  return (
    <section>
      <h1 className={titre}>{t.titre}</h1>
      <div className="mb-4">
        <label htmlFor="annee" className="mb-1 block font-titre text-lg font-bold uppercase tracking-wide">
          {t.annee}
        </label>
        <input
          id="annee"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={b.anneeNaissance ?? ''}
          aria-describedby="annee-aide"
          aria-invalid={erreur}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            maj({ anneeNaissance: v === '' ? undefined : Number(v) });
          }}
          className="min-h-14 w-full rounded-forma border-2 border-texte/15 bg-carte px-4 font-titre text-3xl font-bold tracking-wide"
        />
        <p id="annee-aide" className="mt-1 text-sm text-texte/70">
          {t.anneeAide}
        </p>
        {erreur && (
          <p role="alert" className="mt-1 text-sm font-bold text-danger">
            {t.anneeErreur}
          </p>
        )}
      </div>
      <ChoixUnique
        legende={t.frequence}
        legendeVisible
        nom="frequence"
        colonnes={5}
        valeur={b.seancesParSemaine}
        onChange={(seancesParSemaine) => maj({ seancesParSemaine })}
        options={SEANCES.map((n) => ({ valeur: n, label: String(n) }))}
      />
      <ChoixUnique
        legende={t.duree}
        legendeVisible
        nom="duree"
        colonnes={2}
        valeur={b.dureeMin}
        onChange={(dureeMin) => maj({ dureeMin })}
        options={DUREES.map((m) => ({ valeur: m, label: t.minutes(m) }))}
      />
    </section>
  );
}

export function EtapeParq({ b, maj }: EtapeProps) {
  const t = fr.onboarding.parq;
  return (
    <section>
      <h1 className={titre}>{t.titre}</h1>
      <p className="mb-4 text-texte/70">{t.aide}</p>
      {PARQ_CLES.map((cle) => (
        <ChoixUnique
          key={cle}
          legende={t.questions[cle]}
          legendeVisible
          nom={`parq-${cle}`}
          colonnes={2}
          valeur={b.parq[cle]}
          onChange={(reponse) => maj({ parq: { ...b.parq, [cle]: reponse } })}
          options={[
            { valeur: true, label: t.oui },
            { valeur: false, label: t.non },
          ]}
        />
      ))}
      {parqAlerte(b.parq) && (
        <p role="status" className="carte border border-alerte font-bold">
          {t.alerte}
        </p>
      )}
    </section>
  );
}

export function Recapitulatif({ b }: { b: Brouillon }) {
  const t = fr.onboarding.recap;
  const o = fr.onboarding;
  const materiel = [...b.materiel, ...b.accessoires].map((m) => o.materiel.options[m]).join(', ');
  const lignes: [string, string][] = [
    [t.objectif, b.objectif ? o.objectif.options[b.objectif] : ''],
    [t.niveau, b.level ? o.niveau.options[b.level].label : ''],
    [t.materiel, materiel],
    [t.rythme, t.rythmeValeur(b.seancesParSemaine, b.dureeMin)],
  ];
  return (
    <section>
      <h1 className={titre}>{t.titre}</h1>
      <div className="hero mb-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-volt">{t.programme}</h2>
        <p className="mt-1 font-titre text-4xl font-extrabold italic uppercase leading-none">
          {fr.nomsProgrammes[programmeRecommande(b)]}
        </p>
        <p className="mt-2 text-sm text-sur-encre/80">{t.programmeAide}</p>
      </div>
      <dl className="carte mb-4 grid gap-2">
        {lignes.map(([k, v]) => (
          <div key={k}>
            <dt className="font-titre text-sm font-bold uppercase tracking-[0.15em] text-texte/70">{k}</dt>
            <dd className="font-titre text-xl font-bold uppercase tracking-wide">{v}</dd>
          </div>
        ))}
      </dl>
      {parqAlerte(b.parq) && (
        <p role="status" className="carte border border-alerte font-bold">
          {fr.onboarding.parq.alerte}
        </p>
      )}
    </section>
  );
}
