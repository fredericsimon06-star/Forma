# Décisions

- **Versions** : les versions initialement figées présentaient des vulnérabilités hautes (`npm audit`) ; mises à jour vers les dernières versions stables et figées (`--save-exact`). ESLint reste en 9 (compatibilité des plugins), `@vitejs/plugin-react` en 5 (la v6 impose Babel 8).
- **Thème** : préférence stockée en `localStorage` (clé `forma.theme`) pour éviter un flash au chargement ; sera aussi reflétée dans le profil Dexie à l'onboarding.
- **Icône PWA** : SVG seul pour l'instant (`purpose: any`). PNG 192/512 et icône maskable à produire avant l'audit Lighthouse (jalon 8).
- **Routes** : chargées via `React.lazy`. Les pages sont encore regroupées dans `features/pages.tsx` ; chaque fonctionnalité aura son propre module (donc son propre chunk) à partir du jalon 2.
- **Dexie** : schéma v1 (profil, exercices, programmes, séances, mesures). Les migrations suivront via `version(n)`.
- **CSP** : injectée au build uniquement (le dev server a besoin de scripts inline pour le HMR). Autorise `world.openfoodfacts.org` pour le module nutrition.
- **Polices** : Manrope et Inter auto-hébergées via `@fontsource-variable` (aucun CDN).
