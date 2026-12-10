import { useState } from 'react';
import { fr } from '@/i18n/fr';
import { EnTete } from '@/ui/EnTete';
import { useTheme, type Theme, resoudreSombre } from '@/stores/theme';
import { useProfil } from '@/stores/profile';
import { nutritionRepository } from '@/data/nutrition';
import { profileRepository } from '@/data/repositories';

export function ReglagesPage() {
  const { theme, setTheme } = useTheme();
  const profil = useProfil((s) => s.profil);
  const [afficherExport, setAfficherExport] = useState(false);
  const [afficherSuppression, setAfficherSuppression] = useState(false);
  const [donneesExportees, setDonneesExportees] = useState<string | null>(null);
  const [copieOk, setCopieOk] = useState(false);

  const choixTheme: [Theme, string][] = [
    ['auto', fr.pages.reglages.auto],
    ['clair', fr.pages.reglages.clair],
    ['sombre', fr.pages.reglages.sombre],
  ];

  const handleExport = async () => {
    const profilData = await profileRepository.get();
    const aliments = await nutritionRepository.getAliments();
    const repas = await nutritionRepository.getRepas(new Date().toISOString().split('T')[0] ?? '');
    const objectifs = await nutritionRepository.getObjectifs();

    const exportData = {
      version: 1,
      date: new Date().toISOString(),
      profil: profilData,
      aliments,
      repas,
      objectifsNutrition: objectifs,
    };
    const json = JSON.stringify(exportData, null, 2);
    setDonneesExportees(json);
    setAfficherExport(true);
  };

  const handleCopier = async () => {
    if (donneesExportees) {
      await navigator.clipboard.writeText(donneesExportees);
      setCopieOk(true);
      setTimeout(() => setCopieOk(false), 2000);
    }
  };

  const handleTelecharger = () => {
    if (!donneesExportees) return;
    const blob = new Blob([donneesExportees], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forma-donnees-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (data.profil) await profileRepository.save(data.profil);
      if (data.aliments) {
        for (const a of data.aliments) await nutritionRepository.saveAliment(a);
      }
      if (data.repas) {
        for (const r of data.repas) await nutritionRepository.saveRepas(r);
      }
      if (data.objectifsNutrition) await nutritionRepository.saveObjectifs(data.objectifsNutrition);
      setAfficherExport(false);
      setDonneesExportees(null);
      window.location.reload();
    } catch {
      alert(fr.commun.erreur);
    }
  };

  const handleSupprimerTout = async () => {
    await profileRepository.clear();
    await nutritionRepository.clear();
    setAfficherSuppression(false);
    window.location.reload();
  };

  const isDark = resoudreSombre(theme);

  return (
    <section className="flex flex-col gap-6">
      <EnTete titre={fr.pages.reglages.titre} />

      {/* Thème */}
      <fieldset className="carte">
        <legend className="float-left mb-2 w-full font-titre text-lg font-bold uppercase tracking-wide">
          {fr.pages.reglages.theme}
        </legend>
        <div className="clear-both grid grid-cols-3 gap-2">
          {choixTheme.map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={theme === v}
              onClick={() => setTheme(v)}
              className={`min-h-12 rounded-forma border-2 px-1 font-titre text-base font-bold uppercase tracking-wide transition-colors duration-200 ${
                theme === v
                  ? 'border-bouton bg-bouton text-bouton-texte'
                  : isDark
                  ? 'border-texte/20 bg-encre/30'
                  : 'border-texte/15'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Profil */}
      {profil && (
        <fieldset className="carte">
          <legend className="float-left mb-2 w-full font-titre text-lg font-bold uppercase tracking-wide">
            Profil
          </legend>
          <div className="clear-both grid gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-texte/70">Objectif</span>
              <span className="font-medium">{fr.objectifs[profil.objectif]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-texte/70">Niveau</span>
              <span className="font-medium">{fr.niveaux[profil.level]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-texte/70">Né en</span>
              <span className="font-medium">{profil.anneeNaissance}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-texte/70">Séances/semaine</span>
              <span className="font-medium">{profil.seancesParSemaine}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-texte/70">Durée séance</span>
              <span className="font-medium">{profil.dureeMin} min</span>
            </div>
            <div className="flex justify-between">
              <span className="text-texte/70">Matériel</span>
              <span className="font-medium">
                {profil.materiel.map((m) => fr.bibliotheque.materiel[m] ?? m).join(', ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-texte/70">Accessoires</span>
              <span className="font-medium">
                {profil.accessoires?.map((a) => fr.bibliotheque.accessoires[a] ?? a).join(', ') ?? '—'}
              </span>
            </div>
          </div>
        </fieldset>
      )}

      {/* Accessibilité */}
      <fieldset className="carte">
        <legend className="float-left mb-2 w-full font-titre text-lg font-bold uppercase tracking-wide">
          Accessibilité
        </legend>
        <div className="clear-both space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="font-medium">Réduire les animations</span>
            <span className="text-sm text-texte/70">
              {window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Activé (système)' : 'Désactivé (système)'}
            </span>
          </label>
          <p className="text-sm text-texte/60">
            FORMA respecte le réglage système « Réduire les animations ». Les transitions sont désactivées automatiquement si tu l'as activé dans tes préférences.
          </p>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="font-medium">Contraste élevé</span>
            <span className="text-sm text-texte/70">
              {document.documentElement.classList.contains('high-contrast') ? 'Activé' : 'Désactivé'}
            </span>
          </label>
        </div>
      </fieldset>

      {/* Données & RGPD */}
      <fieldset className="carte">
        <legend className="float-left mb-2 w-full font-titre text-lg font-bold uppercase tracking-wide">
          Données &amp; RGPD
        </legend>
        <div className="clear-both space-y-4">
          <div>
            <h4 className="font-medium mb-2">Export de tes données</h4>
            <p className="text-sm text-texte/70 mb-3">
              Télécharge une copie complète de ton profil, tes aliments, repas et objectifs nutrition au format JSON.
            </p>
            <button type="button" onClick={handleExport} className="btn-secondaire">
              {fr.progression.export.bouton}
            </button>
          </div>

          <div>
            <h4 className="font-medium mb-2">Import de données</h4>
            <p className="text-sm text-texte/70 mb-3">
              Restaure tes données depuis un fichier JSON précédemment exporté.
            </p>
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="input w-full text-sm"
              aria-label="Importer un fichier JSON"
            />
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium mb-2 text-alerte">Supprimer toutes mes données</h4>
            <p className="text-sm text-texte/70 mb-3">
              Cette action est irréversible. Ton profil, tes séances, tes aliments et tes objectifs seront effacés définitivement.
            </p>
            <button
              type="button"
              onClick={() => setAfficherSuppression(true)}
              className="btn-danger text-sm"
            >
              Tout supprimer
            </button>
          </div>
        </div>
      </fieldset>

      {/* Informations légales */}
      <fieldset className="carte">
        <legend className="float-left mb-2 w-full font-titre text-lg font-bold uppercase tracking-wide">
          Informations
        </legend>
        <div className="clear-both space-y-3 text-sm text-texte/70">
          <p><strong>FORMA</strong> — Application de suivi musculation &amp; nutrition</p>
          <p>Version 1.0.0 (Jalon 7)</p>
          <p>100 % locale — aucune donnée ne quitte ton appareil sans ton accord explicite.</p>
          <p>Aucun traceur, aucune publicité, aucun compte requis.</p>
          <p className="pt-2 border-t">
            Licence MIT — Code source disponible sur GitHub.
          </p>
        </div>
      </fieldset>

      {/* Modal Export */}
      {afficherExport && donneesExportees && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-encre/50 p-4" role="dialog" aria-modal="true" aria-labelledby="export-titre">
          <div className="carte w-full max-w-md max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 id="export-titre" className="font-titre text-lg font-bold uppercase">Export JSON</h3>
              <button type="button" onClick={() => setAfficherExport(false)} className="text-texte/70 hover:text-texte" aria-label="Fermer">✕</button>
            </div>
            <div className="p-4">
              <p className="text-sm text-texte/70 mb-3">Copie ou télécharge le fichier JSON ci-dessous :</p>
              <div className="flex gap-2 mb-3">
                <button type="button" onClick={handleCopier} className="btn-principal flex-1" disabled={copieOk}>
                  {copieOk ? '✓ Copié !' : 'Copier dans le presse-papiers'}
                </button>
                <button type="button" onClick={handleTelecharger} className="btn-secondaire flex-1">
                  Télécharger .json
                </button>
              </div>
              <pre className="bg-encre/5 rounded-forma p-3 text-xs overflow-auto max-h-64 font-mono whitespace-pre-wrap">
                {donneesExportees}
              </pre>
            </div>
            <div className="p-4 border-t flex justify-end">
              <button type="button" onClick={() => setAfficherExport(false)} className="btn-secondaire">Fermer</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Suppression */}
      {afficherSuppression && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-encre/50 p-4" role="dialog" aria-modal="true" aria-labelledby="suppr-titre">
          <div className="carte w-full max-w-md">
            <div className="p-4">
              <h3 id="suppr-titre" className="font-titre text-lg font-bold uppercase mb-2">Confirmer la suppression</h3>
              <p className="text-sm text-texte/70 mb-4">
                Cette action est <strong>irréversible</strong>. Toutes tes données (profil, séances, aliments, repas, objectifs) seront effacées.
              </p>
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={() => setAfficherSuppression(false)} className="btn-secondaire">Annuler</button>
                <button type="button" onClick={handleSupprimerTout} className="btn-danger">Tout supprimer</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}