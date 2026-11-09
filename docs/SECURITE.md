# Sécurité (RGPD) — état du jalon 1

## Menaces principales
Injection/XSS via contenus saisis ; fuite de données de santé ; scripts tiers ; perte de données locales ; accès inter-utilisateurs (phase 2).

## Mesures en place
- Local-first : aucune donnée ne quitte l'appareil.
- CSP stricte au build, pas de scripts ni de traceurs tiers, `dangerouslySetInnerHTML` interdit par ESLint.
- Minimisation : année de naissance uniquement ; mineurs refusés sans enregistrement (testé).
- Suppression totale des données (`FormaDB.effacerTout`, testée).
- Dépendances figées, `npm audit` sans vulnérabilité haute.

## Limites connues / à venir
Validation zod des entrées, export/import, pages Confidentialité et Mentions légales (jalon 8) ; RLS et tests d'isolation (phase 2).
