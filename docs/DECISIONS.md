# Décisions

- **Versions** : les versions initialement figées présentaient des vulnérabilités hautes (`npm audit`) ; mises à jour vers les dernières versions stables et figées (`--save-exact`). ESLint reste en 9 (compatibilité des plugins), `@vitejs/plugin-react` en 5 (la v6 impose Babel 8).
- **Thème** : préférence stockée en `localStorage` (clé `forma.theme`) pour éviter un flash au chargement ; sera aussi reflétée dans le profil Dexie à l'onboarding.
- **Icône PWA** : SVG seul pour l'instant (`purpose: any`). PNG 192/512 et icône maskable à produire avant l'audit Lighthouse (jalon 8).
- **Routes** : chargées via `React.lazy`. Les pages sont encore regroupées dans `features/pages.tsx` ; chaque fonctionnalité aura son propre module (donc son propre chunk) à partir du jalon 2.
- **Dexie** : schéma v1 (profil, exercices, programmes, séances, mesures). Les migrations suivront via `version(n)`.
- **CSP** : injectée au build uniquement (le dev server a besoin de scripts inline pour le HMR). Autorise `world.openfoodfacts.org` pour le module nutrition.
- **Polices** : Manrope et Inter auto-hébergées via `@fontsource-variable` (aucun CDN).

## Jalon 2 — Onboarding
- **Profil étendu** : `Profile` reçoit `objectif`, `accessoires` (barre de traction, banc), `dureeMin` et `parqAlerte`. Le modèle de la spec ne les prévoyait pas, mais l'onboarding les demande.
- **Questionnaire santé** : seul un booléen `parqAlerte` est conservé dans le profil ; le détail des réponses n'est pas stocké (minimisation RGPD). Le message d'avis médical s'affiche dès une réponse « oui » et dans le récapitulatif.
- **Mineurs** : l'année de naissance reste en mémoire jusqu'à la validation. Si l'âge est inférieur à 18 ans, un écran bienveillant s'affiche et rien n'est écrit (ni IndexedDB, ni localStorage), ce qui est vérifié par les tests. Le dépôt local refuse aussi l'enregistrement (`MineurRefuseError`). Un lien permet de corriger une année saisie par erreur.
- **« Passer »** : enregistre seulement un drapeau `forma.onboardingPasse` (aucune donnée personnelle). L'app fonctionne sans profil ; aucune vérification d'âge n'est alors faite (voir SECURITE.md).
- **Matériel** : un seul écran regroupe matériel (poids du corps, haltères, élastiques, barre + disques, machines) et accessoires (barre de traction, banc). Le poids du corps est précoché ; au moins un matériel est requis.
- **Programme recommandé** : règle simple et pure (`programmeRecommande`) : sèche ≤ 4 séances → Sèche 3 jours ; sans haltères/barre/machine → Haut du corps à domicile ; 2 séances → Débutant 2 jours (débutant) ou Full Body ; 3 → Full Body ; 4 → Upper/Lower ; 5-6 → PPL (Upper/Lower pour un débutant). Les programmes détaillés arrivent au jalon 4.
- **Validation** : `construireProfil` valide le profil avec zod avant l'enregistrement.
- **Navigation** : une garde redirige vers `/bienvenue` s'il n'y a ni profil ni choix de passer. La barre d'onglets est masquée pendant l'onboarding.
