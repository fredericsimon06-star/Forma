# Jalon 10 — Features Locales (Animations, Programmes Femmes, Tracker, Coach IA) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter 4 fonctionnalités locales (pas de réseau) à FORMA : animations d'exercices Gym Visual, 3 programmes spécial femmes, tracker intelligent (suggestions charges/reps), coach IA local (conseils récupération/adaptation).

**Architecture:** Approche B — tout en local-first (Dexie + domain pur). Les animations s'intègrent au seed `exercices.json` (champ `gifUrl`). Les programmes femmes enrichissent `programmes.json`. Le tracker et le coach sont de nouveaux modules dans `src/domain/` avec UI dans `SeancePage` et `AujourdhuiPage`. Pas de Supabase (phase future).

**Tech Stack:** Vite + React 18 + TypeScript strict + Tailwind ; Dexie (IndexedDB) ; Zustand ; Vitest + Testing Library ; zod pour validation.

**Spec:** Ce plan + `CLAUDE.md` (conventions, identité visuelle, règles de méthode).

## Global Constraints

- Toutes les chaînes dans `src/i18n/fr.ts` (tutoiement, ton motivant mais sobre, kg/cm, JJ/MM/AAAA, virgule décimale)
- Logique pure dans `src/domain/` ; accès données via repositories `src/data/`
- Année de naissance uniquement ; <18 ans refusé
- Pas de `dangerouslySetInnerHTML`, pas de scripts tiers, CSP stricte
- Zones tactiles ≥ 48 px, WCAG AA, animations 200 ms, `prefers-reduced-motion`
- Commits en français : « feat: … » ; décisions dans `docs/DECISIONS.md`
- À chaque étape : lint + typecheck + tests, corriger, commit. Ne pas passer au suivant si tests échouent.

## Review Focus

| Input / Condition | Comportement attendu | Test ciblé |
|-------------------|---------------------|------------|
| Exercice sans `gifUrl` | UI n'affiche pas d'animation, pas d'erreur | `ExerciceDetail` + `SeancePage` |
| `gifUrl` invalide (pas http(s)) | Rejet par zod, message i18n | `exercicesSchema` validation |
| Programme femme non adapté au profil | Onboarding ne le recommande pas | `programmeRecommande` + onboarding |
| Tracker : 1RM null (reps > 12) | Suggestion basée sur volume/reps, pas 1RM | `suggereChargeSuivante` |
| Coach IA : zone gênée 3× | Alerte « consulte un pro » visible | `genererConseils` |

---

### Task 1: Type Exercise — ajout champ `gifUrl` + validation zod

**Files:**
- Modify: `src/domain/types.ts` (interface `Exercise`)
- Modify: `src/domain/exercices.ts` (schéma zod `exerciseSchema`)
- Modify: `src/data/seed/exercices.json` (ajout `gifUrl` sur ~20 exercices clés)
- Test: `src/domain/exercices.test.ts`

**Interfaces:**
- Consumes: `Exercise` existant, `exerciseSchema` existant
- Produits: `Exercise` avec `gifUrl?: string` (optionnel, URL http(s) validée par zod)

- [ ] **Step 1: Write the failing test**

```typescript
// src/domain/exercices.test.ts
import { exerciseSchema } from './exercices';

test('exerciseSchema accepte gifUrl http(s) valide', () => {
  const exo = { id: 'test', nom: 'Test', muscles: ['quadriceps'], equipment: 'poids_du_corps', loadMode: 'reps_seules', unilateral: false, consignes: ['a'], erreurs: [], variantes: {}, mouvement: 'squat', impact: 'faible', gifUrl: 'https://cdn.example.com/squat.gif' };
  const result = exerciseSchema.safeParse(exo);
  expect(result.success).toBe(true);
});

test('exerciseSchema rejette gifUrl invalide (ftp, javascript, relatif)', () => {
  const bad = ['ftp://x.gif', 'javascript:alert(1)', '/local.gif', 'not-a-url'];
  for (const url of bad) {
    const exo = { id: 't', nom: 'T', muscles: ['quadriceps'], equipment: 'poids_du_corps', loadMode: 'reps_seules', unilateral: false, consignes: ['a'], erreurs: [], variantes: {}, mouvement: 'squat', impact: 'faible', gifUrl: url };
    const result = exerciseSchema.safeParse(exo);
    expect(result.success).toBe(false);
  }
});

test('exerciseSchema accepte exercice sans gifUrl', () => {
  const exo = { id: 't', nom: 'T', muscles: ['quadriceps'], equipment: 'poids_du_corps', loadMode: 'reps_seules', unilateral: false, consignes: ['a'], erreurs: [], variantes: {}, mouvement: 'squat', impact: 'faible' };
  expect(exerciseSchema.safeParse(exo).success).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/domain/exercices.test.ts`
Expected: FAIL (champ `gifUrl` absent du schéma)

- [ ] **Step 3: Implement `gifUrl` in `Exercise` type + zod schema**

```typescript
// src/domain/types.ts
export interface Exercise {
  // ... champs existants
  gifUrl?: string; // URL http(s) vers GIF animé (Gym Visual)
}

// src/domain/exercices.ts
export const exerciseSchema = z.object({
  // ... champs existants
  gifUrl: z.string().url({ protocol: /^https?$/ }).optional(),
  // ...
});
```

- [ ] **Step 4: Seed ~20 exercices clés avec `gifUrl` placeholder**

Éditer `src/data/seed/exercices.json` : ajouter `"gifUrl": "https://cdn.gymvisual.com/exercises/{id}.gif"` sur les 20 exercices les plus utilisés (squat_poids_du_corps, goblet_squat, pompes, rdl_halteres, developpe_epaules_halteres, rowing_halteres_unilateral, fentes_arriere, fentes_marchees_halteres, planche, dead_bug, pont_fessier, tractions, dips, developpe_couche_halteres, curl_biceps_halteres, extension_triceps_halteres, eleves_lat_halteres, crunch, russian_twist, gainage_lateral).

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- src/domain/exercices.test.ts`
Expected: PASS

- [ ] **Step 6: Full test suite + lint + typecheck**

Run: `npm run lint && npm run typecheck && npm test`
Expected: All pass

- [ ] **Step 7: Commit**

```bash
git add src/domain/types.ts src/domain/exercices.ts src/data/seed/exercices.json src/domain/exercices.test.ts
git commit -m "feat(domain): ajout champ gifUrl pour animations exercices (Gym Visual)"
```

---

### Task 2: UI — Affichage animation dans `ExerciceDetail` + `SeancePage`

**Files:**
- Modify: `src/features/exercises/ExerciceDetail.tsx`
- Modify: `src/features/seance/SeancePage.tsx`
- Modify: `src/i18n/fr.ts` (clés `exercices.fiche.animation`, `seance.animation`)
- Test: `src/features/exercises/ExerciceDetail.test.tsx`, `src/features/seance/SeancePage.test.tsx`

**Interfaces:**
- Consumes: `Exercise.gifUrl` (optionnel)
- Produits: Composant `<AnimationExercice gifUrl={...} />` réutilisable

- [ ] **Step 1: Write the failing test**

```typescript
// src/features/exercises/ExerciceDetail.test.tsx
import { render, screen } from '@testing-library/react';
import { ExerciceDetail } from './ExerciceDetail';
import { catalogue } from '@/data/seed/exercices'; // seed avec gifUrl

test('affiche l\'animation GIF quand gifUrl présent', () => {
  const exo = catalogue['squat_poids_du_corps']; // a gifUrl dans le seed
  render(<ExerciceDetail params={{ id: exo.id }} />);
  expect(screen.getByAltText(/animation/i)).toHaveAttribute('src', exo.gifUrl);
});

test('n\'affiche pas d\'animation quand gifUrl absent', () => {
  const exoSansGif = { ...catalogue['squat_poids_du_corps'], gifUrl: undefined };
  // mock catalogue
  render(<ExerciceDetail params={{ id: exoSansGif.id }} />);
  expect(screen.queryByAltText(/animation/i)).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/features/exercises/ExerciceDetail.test.tsx`
Expected: FAIL (pas de composant animation)

- [ ] **Step 3: Create `AnimationExercice` component + intégrer**

```tsx
// src/ui/AnimationExercice.tsx
import { fr } from '@/i18n/fr';

interface Props { gifUrl: string; nom: string; }
export function AnimationExercice({ gifUrl, nom }: Props) {
  return (
    <div className="carte mb-4 relative aspect-video overflow-hidden rounded-xl bg-texte/5">
      <img
        src={gifUrl}
        alt={`${fr.exercices.fiche.animation} ${nom}`}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </div>
  );
}
```

Dans `ExerciceDetail.tsx` : importer `AnimationExercice`, afficher sous `EnTete` si `e.gifUrl`.

Dans `SeancePage.tsx` : afficher l'animation de l'exercice en cours (si `actif` et `exercice.gifUrl`) dans la carte d'exécution.

- [ ] **Step 4: i18n**

Ajouter dans `src/i18n/fr.ts` :
```typescript
exercices: {
  fiche: { animation: 'Animation', ... },
  ...
},
seance: { animation: 'Animation du mouvement', ... },
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- src/features/exercises/ExerciceDetail.test.tsx src/features/seance/SeancePage.test.tsx`
Expected: PASS

- [ ] **Step 6: Full test suite + lint + typecheck**

Run: `npm run lint && npm run typecheck && npm test`
Expected: All pass

- [ ] **Step 7: Commit**

```bash
git add src/ui/AnimationExercice.tsx src/features/exercises/ExerciceDetail.tsx src/features/seance/SeancePage.tsx src/i18n/fr.ts src/features/exercises/ExerciceDetail.test.tsx src/features/seance/SeancePage.test.tsx
git commit -m "feat(ui): affichage animations exercices (Gym Visual) dans fiche et séance"
```

---

### Task 3: Programmes spécial femmes — 3 nouveaux programmes dans seed

**Files:**
- Modify: `src/data/seed/programmes.json` (ajout 3 programmes)
- Modify: `src/domain/programmes.ts` (fonction `programmeRecommande` — ajout logique objectifs femmes)
- Modify: `src/i18n/fr.ts` (noms/descriptions programmes, objectifs onboarding)
- Test: `src/domain/programmes.test.ts`

**Interfaces:**
- Consumes: `Programme` type existant, `programmeRecommande(profil)`
- Produits: 3 programmes valides + recommandation onboarding

- [ ] **Step 1: Write the failing test**

```typescript
// src/domain/programmes.test.ts
import { programmeRecommande } from './programmes';
import type { Profil } from './types';

test('recommande "Glutes Focus" pour objectif tonification + 3 séances + femme', () => {
  const profil: Profil = { sexe: 'femme', objectif: 'tonification', niveau: 'debutant', seancesParSemaine: 3, anneeNaissance: 1995, materiel: ['poids_du_corps', 'halteres'], accessoires: [], dureeMin: 45, adaptation: 'standard', parqAlerte: false };
  const rec = programmeRecommande(profil);
  expect(rec.id).toBe('glutes_focus_3j');
});

test('recommande "Body Sculpt" pour objectif prise_de_muscle + 4 séances + femme', () => {
  const profil: Profil = { sexe: 'femme', objectif: 'prise_de_muscle', niveau: 'intermediaire', seancesParSemaine: 4, anneeNaissance: 1990, materiel: ['poids_du_corps', 'halteres', 'elastique'], accessoires: ['banc'], dureeMin: 60, adaptation: 'standard', parqAlerte: false };
  const rec = programmeRecommande(profil);
  expect(rec.id).toBe('body_sculpt_4j');
});

test('recommande "Post Partum" pour objectif remise_en_forme + postpartum: true', () => {
  const profil: Profil = { sexe: 'femme', objectif: 'remise_en_forme', niveau: 'debutant', seancesParSemaine: 3, anneeNaissance: 1995, materiel: ['poids_du_corps'], accessoires: [], dureeMin: 30, adaptation: 'plus_doux', parqAlerte: false, postpartum: true };
  const rec = programmeRecommande(profil);
  expect(rec.id).toBe('post_partum_3j');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/domain/programmes.test.ts`
Expected: FAIL (programmes n'existent pas, `programmeRecommande` ne gère pas `sexe`/`postpartum`)

- [ ] **Step 3: Add 3 programmes dans `programmes.json`**

```json
{
  "id": "glutes_focus_3j",
  "nom": "Glutes Focus 3 jours",
  "description": "Spécial fessiers & jambes — 3 séances/semaine, haltères + poids du corps. Progression ciblée glutes.",
  "objectifs": ["tonification", "prise_de_muscle"],
  "niveaux": ["debutant", "intermediaire"],
  "joursMin": 3,
  "joursMax": 3,
  "seances": [ { "id": "A", "nom": "Fessiers lourds", "items": [...] }, { "id": "B", "nom": "Jambes & gainage", "items": [...] }, { "id": "C", "nom": "Unilatéral & finition", "items": [...] } ]
},
{
  "id": "body_sculpt_4j",
  "nom": "Body Sculpt 4 jours",
  "description": "Haut/bas corps alterné — 4 séances/semaine, matériel complet. Silhouette équilibrée.",
  "objectifs": ["prise_de_muscle", "tonification"],
  "niveaux": ["intermediaire", "avance"],
  "joursMin": 4,
  "joursMax": 4,
  "seances": [ ... 4 séances Upper/Lower ... ]
},
{
  "id": "post_partum_3j",
  "nom": "Post-Partum 3 jours",
  "description": "Reprise progressive — 3 séances/semaine, poids du corps seulement. Gainage, plancher pelvien, mobilité.",
  "objectifs": ["remise_en_forme", "sante"],
  "niveaux": ["debutant"],
  "joursMin": 3,
  "joursMax": 3,
  "seances": [ ... 3 séances doux, sans impact ... ]
}
```
Chaque séance utilise des exercices existants du seed (avec `gifUrl` pour les 20 clés).

- [ ] **Step 4: Étendre `programmeRecommande` pour `sexe` + `postpartum`**

Dans `src/domain/programmes.ts` : ajouter `sexe?: 'homme' | 'femme'` et `postpartum?: boolean` dans `Profil` (ou contexte), puis logique de recommandation.

- [ ] **Step 5: i18n — noms/descriptions + onboarding**

Ajouter dans `src/i18n/fr.ts` :
- `onboarding.objectif.tonification` = « Tonification / Galbe »
- `onboarding.objectif.sante` = « Santé / Bien-être »
- `onboarding.postpartum` = « Je reprends après une grossesse »
- Noms/descriptions des 3 programmes

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- src/domain/programmes.test.ts`
Expected: PASS

- [ ] **Step 7: Full test suite + lint + typecheck**

Run: `npm run lint && npm run typecheck && npm test`
Expected: All pass

- [ ] **Step 8: Commit**

```bash
git add src/data/seed/programmes.json src/domain/programmes.ts src/i18n/fr.ts src/domain/programmes.test.ts
git commit -m "feat(seed): 3 programmes spécial femmes (Glutes Focus, Body Sculpt, Post-Partum) + recommandation onboarding"
```

---

### Task 4: Tracker intelligent — `domain/tracker.ts` suggestions charges/reps

**Files:**
- Create: `src/domain/tracker.ts`
- Create: `src/domain/tracker.test.ts`
- Modify: `src/features/seance/SeancePage.tsx` (affichage suggestion)
- Modify: `src/i18n/fr.ts` (clés `tracker.suggestionCharge`, `tracker.suggestionReps`, `tracker.progression`)
- Test: `src/features/seance/SeancePage.test.tsx`

**Interfaces:**
- Consumes: `Profil`, `HistoriqueSeance` (via `sessionRepository`), `Exercise`, `ProgrammeActif`
- Produits: `suggereChargeSuivante(exerciseId, historique) => { chargeKg: number, repsCible: number, raison: string }`

- [ ] **Step 1: Write the failing test**

```typescript
// src/domain/tracker.test.ts
import { suggereChargeSuivante } from './tracker';
import type { SeanceEffectuee, Exercise } from './types';

test('double progression : +2kg si repsMax atteintes 2× de suite (haltères)', () => {
  const exo: Exercise = { id: 'goblet_squat', equipment: 'halteres', loadMode: 'charge_totale', ... };
  const histo: SeanceEffectuee[] = [
    { exerciseId: 'goblet_squat', series: [{ chargeKg: 16, reps: 12 }, { chargeKg: 16, reps: 12 }, { chargeKg: 16, reps: 10 }] },
    { exerciseId: 'goblet_squat', series: [{ chargeKg: 16, reps: 12 }, { chargeKg: 16, reps: 12 }, { chargeKg: 16, reps: 12 }] },
  ];
  const sug = suggereChargeSuivante(exo, histo);
  expect(sug.chargeKg).toBe(18); // +2kg (palier haltères)
  expect(sug.repsCible).toBe(8); // repart sur bas de fourchette
});

test('pas d\'augmentation si repsMax non atteintes', () => {
  const exo: Exercise = { id: 'goblet_squat', equipment: 'halteres', loadMode: 'charge_totale', ... };
  const histo: SeanceEffectuee[] = [
    { exerciseId: 'goblet_squat', series: [{ chargeKg: 16, reps: 8 }, { chargeKg: 16, reps: 8 }, { chargeKg: 16, reps: 7 }] },
  ];
  const sug = suggereChargeSuivante(exo, histo);
  expect(sug.chargeKg).toBe(16); // même charge
  expect(sug.repsCible).toBe(12); // vise haut de fourchette
});

test('exercice poids du corps : suggestion reps +2', () => {
  const exo: Exercise = { id: 'pompes', equipment: 'poids_du_corps', loadMode: 'reps_seules', ... };
  const histo: SeanceEffectuee[] = [
    { exerciseId: 'pompes', series: [{ reps: 15 }, { reps: 15 }, { reps: 14 }] },
    { exerciseId: 'pompes', series: [{ reps: 15 }, { reps: 15 }, { reps: 15 }] },
  ];
  const sug = suggereChargeSuivante(exo, histo);
  expect(sug.chargeKg).toBe(0);
  expect(sug.repsCible).toBe(17); // +2 reps
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/domain/tracker.test.ts`
Expected: FAIL (module n'existe pas)

- [ ] **Step 3: Implement `tracker.ts`**

```typescript
// src/domain/tracker.ts
import type { Exercise, SeanceEffectuee } from './types';
import { PALIER_CHARGE } from './progression';

export interface SuggestionTracker {
  chargeKg: number;
  repsCible: number;
  raison: string; // code i18n ou texte
}

export function suggereChargeSuivante(exercise: Exercise, historique: SeanceEffectuee[]): SuggestionTracker {
  // 1. Filtrer historique pour cet exercice (3 dernières séances max)
  const seances = historique.filter(s => s.exerciseId === exercise.id).slice(-3);
  if (seances.length === 0) return { chargeKg: 0, repsCible: exercise.repsMin ?? 8, raison: 'tracker.premiereSeance' };

  // 2. Dernière séance validée
  const derniere = seances[seances.length - 1];
  const repsMaxAtteintes = derniere.series.every(s => (s.reps ?? 0) >= (exercise.repsMax ?? 12));

  // 3. Double progression : 2 séances consécutives à repsMax
  const deuxFois = seances.length >= 2 && seances.slice(-2).every(s => s.series.every(se => (se.reps ?? 0) >= (exercise.repsMax ?? 12)));

  // 4. Selon matériel
  if (exercise.loadMode === 'reps_seules' || exercise.equipment === 'poids_du_corps') {
    if (deuxFois) return { chargeKg: 0, repsCible: (derniere.series[0].reps ?? 8) + 2, raison: 'tracker.progressionReps' };
    return { chargeKg: 0, repsCible: exercise.repsMax ?? 12, raison: 'tracker.viseRepsMax' };
  }

  // Charge externe (haltères, barre, machine, lest)
  const palier = PALIER_CHARGE[exercise.equipment] ?? 2.5;
  const chargeActuelle = Math.max(...derniere.series.map(s => s.chargeKg ?? 0));

  if (deuxFois) {
    return { chargeKg: chargeActuelle + palier, repsCible: exercise.repsMin ?? 8, raison: 'tracker.progressionCharge' };
  }
  if (repsMaxAtteintes) {
    return { chargeKg: chargeActuelle, repsCible: exercise.repsMax ?? 12, raison: 'tracker.presqueLa' };
  }
  return { chargeKg: chargeActuelle, repsCible: exercise.repsMax ?? 12, raison: 'tracker.viseRepsMax' };
}
```

- [ ] **Step 4: UI dans `SeancePage` — afficher suggestion sous l'exercice en cours**

Dans `SeancePage.tsx` : importer `suggereChargeSuivante`, calculer au montage, afficher une pastille « Suggestion : 18 kg × 8 » avec `raison` traduite.

- [ ] **Step 5: i18n**

Ajouter dans `src/i18n/fr.ts` sous `tracker:` :
```typescript
suggestionCharge: 'Prochaine charge : {charge} kg × {reps} reps',
suggestionReps: 'Vise {reps} reps',
progressionCharge: 'Tu as validé 2× le max → +{palier} kg',
progressionReps: 'Tu as validé 2× le max → +2 reps',
presqueLa: 'Encore une séance au max pour progresser',
viseRepsMax: 'Vise le haut de la fourchette',
premiereSeance: 'Première séance — note ta charge',
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- src/domain/tracker.test.ts src/features/seance/SeancePage.test.tsx`
Expected: PASS

- [ ] **Step 7: Full test suite + lint + typecheck**

Run: `npm run lint && npm run typecheck && npm test`
Expected: All pass

- [ ] **Step 8: Commit**

```bash
git add src/domain/tracker.ts src/domain/tracker.test.ts src/features/seance/SeancePage.tsx src/i18n/fr.ts src/features/seance/SeancePage.test.tsx
git commit -m "feat(domain): tracker intelligent (double progression) + UI suggestion en séance"
```

---

### Task 5: Coach IA local — `domain/coach.ts` conseils récupération/adaptation

**Files:**
- Create: `src/domain/coach.ts`
- Create: `src/domain/coach.test.ts`
- Modify: `src/features/accueil/AujourdhuiPage.tsx` (carte « Coach » en haut)
- Modify: `src/i18n/fr.ts` (clés `coach.*`)
- Test: `src/features/accueil/AujourdhuiPage.test.tsx`

**Interfaces:**
- Consumes: `Profil`, `HistoriqueSeance` (7 derniers jours), `GennesRecentes` (zones signalées)
- Produits: `genererConseils(profil, historique, gennes) => Conseil[]`

```typescript
interface Conseil {
  type: 'recuperation' | 'adaptation' | 'alerte' | 'motivation';
  titre: string;
  message: string;
  action?: { label: string; href: string };
  priorite: number; // 1=haute, 3=basse
}
```

- [ ] **Step 1: Write the failing test**

```typescript
// src/domain/coach.test.ts
import { genererConseils } from './coach';
import type { Profil, SeanceEffectuee, Gene } from './types';

test('alerte si même zone 3× en 7 jours', () => {
  const profil: Profil = { anneeNaissance: 1990, ... };
  const gennes: Gene[] = [
    { zone: 'epaule', date: '2026-12-10' },
    { zone: 'epaule', date: '2026-12-08' },
    { zone: 'epaule', date: '2026-12-05' },
  ];
  const conseils = genererConseils(profil, [], gennes);
  const alerte = conseils.find(c => c.type === 'alerte');
  expect(alerte).toBeDefined();
  expect(alerte!.message).toContain('épaule');
  expect(alerte!.action?.href).toBe('/reglages'); // ou lien vers pro
});

test('conseil récup si volume élevé 5+ séances / 7j', () => {
  const profil: Profil = { anneeNaissance: 1990, ... };
  const histo: SeanceEffectuee[] = Array(6).fill({ date: '...', exercises: [...] }); // 6 séances
  const conseils = genererConseils(profil, histo, []);
  const recup = conseils.find(c => c.type === 'recuperation');
  expect(recup).toBeDefined();
  expect(recup!.message).toContain('repos');
});

test('conseil adaptation si "Trop dur" 2× sur 3 dernières séances', () => {
  const profil: Profil = { anneeNaissance: 1990, ... };
  const histo: SeanceEffectuee[] = [
    { date: '...', ressentiGlobal: 'trop_dur' },
    { date: '...', ressentiGlobal: 'bon' },
    { date: '...', ressentiGlobal: 'trop_dur' },
  ];
  const conseils = genererConseils(profil, histo, []);
  const adapt = conseils.find(c => c.type === 'adaptation');
  expect(adapt).toBeDefined();
  expect(adapt!.message).toContain('deload');
});

test('message motivation si tout va bien', () => {
  const profil: Profil = { anneeNaissance: 1990, ... };
  const histo: SeanceEffectuee[] = [
    { date: '...', ressentiGlobal: 'bon' },
    { date: '...', ressentiGlobal: 'facile' },
  ];
  const conseils = genererConseils(profil, histo, []);
  const motiv = conseils.find(c => c.type === 'motivation');
  expect(motiv).toBeDefined();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/domain/coach.test.ts`
Expected: FAIL (module n'existe pas)

- [ ] **Step 3: Implement `coach.ts`**

```typescript
// src/domain/coach.ts
import type { Profil, SeanceEffectuee, Gene } from './types';

export interface Conseil {
  type: 'recuperation' | 'adaptation' | 'alerte' | 'motivation';
  titre: string;
  message: string;
  action?: { label: string; href: string };
  priorite: number;
}

export function genererConseils(profil: Profil, historique: SeanceEffectuee[], gennes: Gene[]): Conseil[] {
  const conseils: Conseil[] = [];
  const maintenant = Date.now();
  const septJours = 7 * 24 * 60 * 60 * 1000;

  // 1. Alerte zone gênée ≥ 3× en 7j
  const zonesCount = new Map<string, number>();
  for (const g of gennes) {
    if (maintenant - new Date(g.date).getTime() < septJours) {
      zonesCount.set(g.zone, (zonesCount.get(g.zone) ?? 0) + 1);
    }
  }
  for (const [zone, count] of zonesCount) {
    if (count >= 3) {
      conseils.push({
        type: 'alerte',
        titre: 'Zone sensible détectée',
        message: `Ta ${zone} a été signalée ${count} fois cette semaine. Pense à consulter un pro si ça persiste.`,
        action: { label: 'Voir un kiné', href: 'https://www.ordre-masseurs-kinésithérapeutes.fr/annuaire' },
        priorite: 1,
      });
    }
  }

  // 2. Récupération : ≥ 5 séances sur 7j
  const seances7j = historique.filter(s => maintenant - new Date(s.date).getTime() < septJours);
  if (seances7j.length >= 5) {
    conseils.push({
      type: 'recuperation',
      titre: 'Attention à la récup',
      message: `${seances7j.length} séances en 7 jours. Programme un jour de repos complet ou une séance mobilité légère.`,
      action: { label: 'Voir progression', href: '/progression' },
      priorite: 2,
    });
  }

  // 3. Adaptation : "Trop dur" ≥ 2× sur 3 dernières
  const troisDernieres = historique.slice(-3);
  const tropDurCount = troisDernieres.filter(s => s.ressentiGlobal === 'trop_dur').length;
  if (tropDurCount >= 2) {
    conseils.push({
      type: 'adaptation',
      titre: 'Séances trop dures ?',
      message: 'Tu as trouvé 2 des 3 dernières séances "Trop dures". Envisage un deload (-20% volume) ou passe en adaptation "Plus douce".',
      action: { label: 'Changer adaptation', href: '/reglages' },
      priorite: 2,
    });
  }

  // 4. Motivation si rien d'autre
  if (conseils.length === 0) {
    const messages = [
      'Régularité = résultats. Continue comme ça !',
      'Chaque séance compte, même les "moyennes".',
      'Ton corps s\'adapte pendant le repos, pas pendant l\'effort.',
    ];
    conseils.push({
      type: 'motivation',
      titre: 'Ça avance',
      message: messages[Math.floor(Math.random() * messages.length)],
      priorite: 3,
    });
  }

  return conseils.sort((a, b) => a.priorite - b.priorite);
}
```

- [ ] **Step 4: UI dans `AujourdhuiPage` — carte Coach en haut**

Dans `AujourdhuiPage.tsx` : appeler `genererConseils` au montage (via `useEffect` + stores), afficher la première conseil (priorité 1) dans une carte `.hero` ou `.carte` avec bouton action si présent.

- [ ] **Step 5: i18n**

Ajouter dans `src/i18n/fr.ts` sous `coach:` :
```typescript
alerteZone: 'Zone sensible : {zone} signalée {count} fois',
recuperationVolume: '{count} séances en 7 jours — prévois du repos',
adaptationTropDur: '2 séances "Trop dur" sur 3 — deload recommandé',
motivation: [ 'Régularité = résultats...', 'Chaque séance compte...', 'Ton corps s\'adapte pendant le repos...' ],
voirKine: 'Voir un kiné',
voirProgression: 'Voir progression',
changerAdaptation: 'Changer adaptation',
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- src/domain/coach.test.ts src/features/accueil/AujourdhuiPage.test.tsx`
Expected: PASS

- [ ] **Step 7: Full test suite + lint + typecheck**

Run: `npm run lint && npm run typecheck && npm test`
Expected: All pass

- [ ] **Step 8: Commit**

```bash
git add src/domain/coach.ts src/domain/coach.test.ts src/features/accueil/AujourdhuiPage.tsx src/i18n/fr.ts src/features/accueil/AujourdhuiPage.test.tsx
git commit -m "feat(domain): coach IA local (récupération, adaptation, alerte) + carte accueil"
```

---

### Task 6: Intégration onboarding — champ `sexe` + `postpartum` + objectifs étendus

**Files:**
- Modify: `src/features/onboarding/Onboarding.tsx` (nouvelles étapes / champs)
- Modify: `src/stores/profile.ts` (type `Profil` + `construireProfil`)
- Modify: `src/domain/types.ts` (Profil étendu)
- Modify: `src/i18n/fr.ts` (strings onboarding)
- Test: `src/features/onboarding/Onboarding.test.tsx`, `e2e/onboarding.spec.ts`

**Interfaces:**
- Consumes: `Profil` avec `sexe?`, `postpartum?`, objectifs étendus
- Produits: Profil complet pour recommandation programmes femmes

- [ ] **Step 1: Write the failing test** (unit + e2e)

```typescript
// src/features/onboarding/Onboarding.test.tsx
test('étape sexe affichée après niveau', async () => {
  render(<Onboarding />);
  // ... navigation jusqu'à étape sexe
  expect(screen.getByText(/sexe/i)).toBeInTheDocument();
});

test('étape postpartum affichée si femme + remise_en_forme', async () => {
  // ... sélection femme + remise_en_forme
  expect(screen.getByText(/post.?partum|grossesse/i)).toBeInTheDocument();
});
```

```typescript
// e2e/onboarding.spec.ts (ajout dans describe existant)
test('parcours femme avec postpartum recommande Post-Partum', async ({ page }) => {
  // ... remplir onboarding : femme, remise_en_forme, debutant, 3 séances, poids du corps, postpartum oui
  await expect(page.getByRole('heading', { name: /Post.?Partum/i })).toBeVisible();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/features/onboarding/Onboarding.test.tsx` && `npm run test:e2e -- e2e/onboarding.spec.ts`
Expected: FAIL

- [ ] **Step 3: Implémenter étapes onboarding**

Dans `Onboarding.tsx` : ajouter étape « Sexe » (Homme/Femme/Autre) après niveau, étape « Post-partum » conditionnelle (si femme + objectif remise_en_forme/sante). Mettre à jour `construireProfil` + store `profile.ts`.

- [ ] **Step 4: Étendre `Profil` type + zod validation**

Dans `src/domain/types.ts` :
```typescript
export interface Profil {
  // ... existants
  sexe?: 'homme' | 'femme' | 'autre';
  postpartum?: boolean;
}
```
Objectifs étendus : ajouter `'tonification'`, `'sante'` dans `OBJECTIFS`.

- [ ] **Step 5: i18n onboarding**

Ajouter dans `src/i18n/fr.ts` :
```typescript
onboarding: {
  sexe: { titre: 'Comment t\'identifies-tu ?', homme: 'Homme', femme: 'Femme', autre: 'Autre / Préfère ne pas dire' },
  postpartum: { titre: 'Reprise après grossesse ?', oui: 'Oui, il y a moins d\'un an', non: 'Non' },
  objectif: { tonification: 'Tonification / Galbe', sante: 'Santé / Bien-être' },
  ...
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- src/features/onboarding/Onboarding.test.tsx` && `npm run test:e2e -- e2e/onboarding.spec.ts`
Expected: PASS

- [ ] **Step 7: Full test suite + lint + typecheck**

Run: `npm run lint && npm run typecheck && npm test`
Expected: All pass

- [ ] **Step 8: Commit**

```bash
git add src/features/onboarding/Onboarding.tsx src/stores/profile.ts src/domain/types.ts src/i18n/fr.ts src/features/onboarding/Onboarding.test.tsx e2e/onboarding.spec.ts
git commit -m "feat(onboarding): sexe + postpartum + objectifs étendus (tonification, santé) pour programmes femmes"
```

---

### Task 7: Build APK + vérification complète (jalon 10 complet)

**Files:**
- (aucun nouveau — vérification existante)

**Interfaces:**
- Tous les modules ci-dessus intégrés

- [ ] **Step 1: Full test suite**

Run: `npm run lint && npm run typecheck && npm test && npm run test:e2e`
Expected: All pass (lint 0 warning, typecheck 0 erreur, 512+ unit tests, 12+ e2e tests)

- [ ] **Step 2: Build production**

Run: `npm run build`
Expected: Build successful, PWA generated

- [ ] **Step 3: Trigger GitHub Actions APK build**

```bash
git push origin main
```
Vérifier sur GitHub Actions que le build `forma-apk-release` produit `app-release.apk` vert.

- [ ] **Step 4: Installer APK sur téléphone + test manuel**

- Ouvrir app → onboarding femme + postpartum → vérifie programme Post-Partum recommandé
- Séance → vérifie animation GIF + suggestion tracker
- Accueil → vérifie carte Coach
- Réglages → export/import JSON → vérifie données conservées

- [ ] **Step 5: Commit final jalon 10**

```bash
git add -A
git commit -m "feat: jalon 10 — animations Gym Visual, 3 programmes femmes, tracker intelligent, coach IA local (Approche B)

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

## Self-Review Checklist

- [x] Spec coverage: 4 fonctionnalités demandées → 7 tasks (types, UI animations, seed programmes, tracker, coach, onboarding, build final)
- [x] Step scan: chaque step = une action vérifiable (test fail → implément → test pass → lint/typecheck → commit)
- [x] Type consistency: `Exercise.gifUrl`, `Profil.sexe/postpartum`, `SuggestionTracker`, `Conseil` définis une fois et réutilisés
- [x] Review Focus: 5 cas critiques listés avec tests dédiés dans tasks 1, 3, 4, 5
- [x] Proportion: plan ~400 lignes pour ~2000 lignes de code estimées (ratio ~1:5, acceptable)

---

**Plan saved to:** `docs/superpowers/plans/2026-12-12-jalon10-features-locales.md`

**Recommended execution:** **Native** (vous implémentez dans cette session) — les tasks sont séquentielles avec interfaces bien définies, peu de parallélisme utile, et le coût d'un contexte frais par task (subagent) n'est pas justifié pour ce volume. Un review final sur la branche complète suffira.