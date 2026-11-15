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

## Jalon 3 — Domaine
- **Configuration** : valeurs par défaut de la spec dans `config-adaptation.json`. Là où la spec est muette, valeurs retenues : 18-29 → échauffement 5 min, aucun deload systématique ; 60+ → deload 4-5 semaines, 48 h de récupération ; 50-59 et 60+ → mobilité conservée et variantes confort par défaut (comme 40-49). Plages de la spec arrondies : volume −10 à −15 % → ×0,875 ; échauffement 60+ « 10 à 12 min » → 12 ; repos 60+ « +30 à +45 s » → +45 s sur les exercices lourds, +30 s sur les autres.
- **Réglage d'adaptation** : « Standard » ignore l'âge (tranche 18-29) ; « Plus doux » / « Plus intense » décalent d'une tranche. Le réglage manuel prime : il désactive l'assouplissement lié au ressenti. Les gênes répétées s'appliquent toujours (sécurité).
- **Exercice « lourd »** : charge externe (hors poids du corps et élastique) et 8 répétitions maximum.
- **Volume** : on retire des séries une à une, sur les derniers exercices d'abord, sans descendre sous 2 séries (ou 1 si l'exercice n'en avait qu'une). À 18 séries, −20 % donne −22 % (14 séries) car le nombre de séries est entier.
- **Durée maximale (60+, 45 min)** : estimation = échauffement + séries × (40 s de travail + repos). On retire d'abord les accessoires, dernier d'abord, puis les autres exercices, sauf l'équilibre, sans descendre sous 3 exercices. La durée choisie à l'onboarding n'est pas encore utilisée (programmes au jalon 4).
- **Progression** : charge de référence = la plus lourde des séries validées (la moins aidée pour l'assistance). Pour un exercice unilatéral, les deux côtés doivent atteindre repsMax. Palier par matériel (halteres 2 kg par main, barre 2,5, machine 5, lest 2, assistance 5), divisé par 2 à partir de 50 ans. Chronométré : +5 s. Sans variante plus difficile : lest (2 kg) seulement si l'utilisateur en a.
- **1RM Epley** : pas d'estimation au-delà de 12 répétitions (retourne null). Lesté : calculé sur la charge ajoutée ; poids du corps, assisté et chronométré : pas de 1RM.
- **Volume** : le poids du corps seul compte en répétitions (tonnage 0) ; le lesté et l'assisté utilisent le poids de corps s'il est connu.
- **Explications** : le domaine renvoie des codes structurés ; les textes français sont dans `i18n/explications.ts` (aucun texte en dur dans le domaine).
- **Ressenti** : assouplir si « Trop dur » apparaît au moins 2 fois dans les 3 dernières séances. Alerte santé si une zone est signalée au moins 3 fois (l'appelant choisit la période de référence). Les zones de gêne sont reliées aux muscles par une table modifiable dans le JSON (approximative).

## Identité visuelle sportive (entre les jalons 3 et 4)
- **Changement de direction** : la spec demandait un style chaleureux et lumineux, « pas de noir/rouge salle de sport ». À la demande de l'utilisateur, l'interface devient plus sportive : encre très sombre, vert fluo (volt) et titres condensés en italique. Le rouge reste exclu ; l'orange corail n'est gardé que comme couleur secondaire.
- **Polices** : Barlow Condensed (licence OFL) remplace Manrope ; seules les graisses 700 et 800 (latin) sont embarquées.
- **Contraste** : en mode clair le volt est illisible sur fond crème ; le bouton principal et les choix sélectionnés y sont donc encre avec texte volt, et inversement en mode sombre. Le volt sert de texte seulement sur fond encre.
- **Onboarding** : numéro d'étape en grand (le texte « Étape n sur 5 » reste lu par les lecteurs d'écran), progression en 5 segments inclinés, pied de page opaque collant, choix du nombre de séances par chiffres seuls dans un groupe nommé « Séances par semaine ».
- **Icône de l'app et couleurs de la PWA** mises à jour (encre et volt).

## Jalon 4 — Bibliothèque d'exercices et programmes
- **Volume du seed** : 78 exercices (minimum demandé : 60) et 7 programmes complets (minimum : 4) : Full Body 3 jours A/B/C, Débutant 2 jours, Upper/Lower 4 jours, PPL 5-6 jours, Sèche 3 jours, Haut du corps à domicile, Fessiers & abdos. Les 6 programmes recommandés par l'onboarding existent tous.
- **Contenu rédigé par l'assistant** : consignes et erreurs fréquentes sont des textes originaux, volontairement prudents. Ils doivent être relus par un coach ou un kinésithérapeute avant une mise en production publique.
- **Pas de vidéo inventée** : aucun `videoUrl` dans le seed. Le champ est modifiable (placeholder « à remplacer »), limité à http(s).
- **Accessoires** : `Exercise.accessoires` (banc, barre de traction) s'ajoute au modèle de la spec, car le matériel seul ne dit pas si un exercice est réalisable. Un exercice sans accessoire est toujours disponible pour le poids du corps.
- **Programmes mixtes** : chaque programme combine au moins deux types de matériel (testé). « Haut du corps à domicile » n'utilise que poids du corps et élastique.
- **Cycle de 4 semaines** : les séances se suivent dans l'ordre et reprennent au début (PPL à 5 jours : la rotation continue d'une semaine à l'autre). Le nombre de jours se choisit dans la plage du programme.
- **Données** : le seed reste dans le code ; seules les données de l'utilisateur vont dans Dexie (schéma v2, table `fichesPerso`). L'effacement total les supprime aussi (testé).
- **Fiche perso** : le lien vidéo d'un exercice créé passe aussi par la fiche, pour pouvoir le modifier ou l'effacer comme pour les autres.
- **Programmes du catalogue non modifiables** : on les duplique en programme personnalisé. Un exercice perso utilisé par un programme perso ne peut pas être supprimé.
- **Éditeur** : glisser-déposer (dnd-kit, poignée) et boutons monter/descendre pour le clavier et le tactile. Les nombres sont validés à la sortie du champ. Le « matériel par exercice » se règle en remplaçant l'exercice par une alternative du même mouvement. Les blocs superset, circuit et finisher des programmes du catalogue sont conservés mais pas encore éditables.
- **Adaptation visible** : la page d'un programme montre chaque séance adaptée au profil, avec la pastille « Adaptée à ton profil » et le détail des explications.
- **Dépendances** : `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (versions figées, `npm audit` sans vulnérabilité haute).
