# FORMA — CLAUDE.md

## Objectif
PWA mobile-first, 100 % française, 100 % gratuite, de suivi de musculation et de nutrition. Séances MIXTES (poids du corps + haltères + autre matériel), adaptées au niveau et à l'âge (18+). Originale : aucune copie de marque, texte ou visuel existant.

## Stack
Vite + React 18 + TypeScript strict + Tailwind ; React Router ; Zustand ; Dexie (IndexedDB, local-first) ; vite-plugin-pwa (Workbox) ; Recharts ; Vitest + Testing Library ; Playwright (jalon 9) ; ESLint + Prettier ; zod pour la validation. Phase 2 optionnelle : Supabase (RLS stricte, UE).

## Commandes
`npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm test` · `npm audit --audit-level=high`

## Conventions
- Toutes les chaînes dans `src/i18n/fr.ts` (aucun texte en dur). Tutoiement, ton motivant mais sobre. kg, cm, JJ/MM/AAAA, virgule décimale.
- Logique pure et testée dans `src/domain/` ; accès aux données uniquement via les repositories (`src/data/`), interchangeables local/distant.
- Année de naissance uniquement (jamais la date complète). Moins de 18 ans : accès refusé, rien n'est enregistré.
- Pas de `dangerouslySetInnerHTML`, pas de scripts tiers, pas d'analytics sans consentement. CSP stricte (injectée au build).
- Aucun secret dans le dépôt (`.env.example` uniquement). Versions figées. Aucun paiement côté pratiquants, aucune fonction verrouillée.
- Aucune URL vidéo inventée : champs vides modifiables, exemple marqué « à remplacer ».
- Zones tactiles ≥ 48 px, WCAG AA, animations 200 ms, `prefers-reduced-motion` respecté.
- Commits en français : « feat: … ». Décisions dans `docs/DECISIONS.md`.

## Règles de méthode
À chaque jalon : lint + typecheck + tests, corriger, commit. Ne pas passer au suivant si les tests échouent. Relire ce fichier à chaque jalon.

## Jalons
1 Socle ✅ · 2 Onboarding ✅ · 3 Domaine ✅ (progression, adaptation, 1RM, volume) · 4 Exercices + programmes · 5 Accueil + séance mixte · 6 Progression/export · 7 Nutrition · 8 Réglages/RGPD/a11y/Lighthouse · 9 E2E Playwright · 10 (optionnel) Supabase

## Domaine (jalon 3) — à relire avant les jalons 4 et 5
- `src/data/config-adaptation.json` : toutes les valeurs d'adaptation (échauffement, repos, volume, deload, paliers, seuils de ressenti…), validées par zod au chargement (`domain/config.ts`). On les change sans toucher au code.
- `domain/adaptation.ts` : `adapterSeance(profil, modèle, catalogue, contexte)` → séance adaptée + `explications` structurées (codes, sans texte). Les textes français sont dans `i18n/explications.ts`.
- `domain/progression.ts` : `proposerProgression` (double progression). `domain/rm.ts` (Epley), `domain/volume.ts`, `domain/ressenti.ts`.
- Conventions pour le seed du jalon 4 : `mouvement` ∈ squat, charniere, fente, poussee_horizontale, poussee_verticale, tirage_horizontal, tirage_vertical, gainage, equilibre… ; `muscles` ∈ pectoraux, dos, epaules, biceps, triceps, avant_bras, quadriceps, ischios, fessiers, mollets, abdos, lombaires.

## Identité visuelle (révisée après le jalon 3)
Look « sport éditorial » demandé par l'utilisateur, qui remplace la palette chaleureuse de la spec initiale.
- Couleurs en variables CSS (`src/index.css`, thème clair et sombre) : encre `#0E1A16`, vert fluo « volt » `#D4FF3A`, vert profond `#0B5D4F` (accent en clair), fond `#F2F0EA`. Bouton principal = encre + volt en clair, volt + encre en sombre. Texte d'erreur = `danger`, jamais `secondaire` (contraste insuffisant).
- Typographies auto-hébergées : Barlow Condensed (titres, chiffres, boutons ; h1 en italique majuscule) et Inter (texte). Manrope n'est plus utilisée.
- Composants : `.hero` (bandeau encre à diagonales), `.slash`, `.carte`, `.btn-principal`, `.btn-secondaire`, `ui/Choix.tsx` (cartes à cocher), `ui/TabBar.tsx` (barre flottante), `ui/Icones.tsx` (icônes linéaires originales).
- Garder : zones tactiles ≥ 48 px, contraste AA, `prefers-reduced-motion`, mode sombre complet.
