# Sécurité (RGPD) — état du jalon 1

## Menaces principales
Injection/XSS via contenus saisis ; fuite de données de santé ; scripts tiers ; perte de données locales ; accès inter-utilisateurs (phase 2).

## Mesures en place
- Local-first : aucune donnée ne quitte l'appareil.
- CSP stricte au build, pas de scripts ni de traceurs tiers, `dangerouslySetInnerHTML` interdit par ESLint.
- Minimisation : année de naissance uniquement ; mineurs refusés sans enregistrement (testé).
- Suppression totale des données (`FormaDB.effacerTout`, testée).
- Dépendances figées, `npm audit` sans vulnérabilité haute.

## Onboarding (jalon 2)
- Les moins de 18 ans sont refusés sans aucune écriture locale (testé). Données de santé : un seul booléen conservé, le détail des réponses n'est jamais stocké.
- Entrées validées avec zod avant enregistrement ; l'année de naissance est la seule donnée d'âge conservée.

## Bibliothèque (jalon 4)
- Exercices et programmes personnalisés validés par zod avant enregistrement ; affichage par React (échappement systématique), jamais de `dangerouslySetInnerHTML`.
- Liens vidéo : seuls `http:` et `https:` sont acceptés (`javascript:` et `data:` refusés, testé) ; ils s'ouvrent dans un nouvel onglet avec `rel="noopener noreferrer"`. La CSP n'est pas élargie : aucune vidéo n'est chargée dans l'app.
- Notes, exercices et programmes perso restent sur l'appareil et sont supprimés par l'effacement total.

## Limites connues / à venir
- Le contrôle d'âge repose sur la déclaration de l'utilisateur et peut être contourné (changer l'année, ou choisir « Passer »). C'est inhérent à une app sans compte et local-first.
Validation zod des entrées, export/import, pages Confidentialité et Mentions légales (jalon 8) ; RLS et tests d'isolation (phase 2).
