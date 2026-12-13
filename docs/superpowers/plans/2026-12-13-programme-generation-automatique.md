# Génération Automatique de Programmes d'Exercices - Plan d'Implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implémenter la génération automatique de programmes d'exercices dans FORMA, permettant de créer des séances complètes avec des exercices adaptés à l'objectif, au niveau et au matériel de l'utilisateur.

**Architecture:** La génération se fait dans `domain/programmes.ts` en tant que fonction pure testable. Elle sélectionne des exercices du catalogue selon les filtres (objectif, niveau, matériel) et crée les séances. La UI (`ProgrammeEditor.tsx`) déclenche cette fonction.

**Tech Stack:** TypeScript strict, Vitest + Testing Library, Zod validation, React 18, Zustand store, Dexie IndexedDB

**Spec:** Cette fonctionnalité répond au bug reporté: "Après avoir rempli les champs [du programme], il ne confectionne pas de programmes automatiquement".

## Global Constraints

- Tous les textes dans `src/i18n/fr.ts`
- Fonctions pures dans `src/domain/` avec tests unitaires
- Validation Zod sur les entrées
- Respecter les conventions du CLAUDE.md (typos, noms de champs, etc.)
- Les exercices doivent être sélectionnés du catalogue (`src/data/seed/exercices.json`)
- Un programme doit avoir au moins 1 exercice par séance (validation actuelle)

## Review Focus

1. La fonction doit gérer le cas où l'utilisateur n'a pas de matériel (remplacement par poids du corps)
2. Les exercices sélectionnés doivent correspondre à l'objectif fitness
3. La génération doit produire un programme valide (passant à la validation zod)
4. La fonction doit fonctionner avec les types existants (Objectif, Level, Disponibilite)
5. La UI doit offrir un bouton clair pour déclencher la génération

---

## Fichiers impliqués

- **Créer:** `src/domain/programmes.ts` - ajouter fonction `genererProgrammeAvecExercices`
- **Modifier:** `src/features/programs/ProgrammeEditor.tsx` - ajouter bouton de génération
- **Créer:** `src/domain/__tests__/programmes.test.ts` - tests unitaires
- **Modifier:** `src/i18n/fr.ts` - ajouter chaînes i18n pour le bouton

---

### Task 1: Analyser le catalogue et les types existants

**Files:**
- Lire: `src/data/seed/exercices.json`
- Lire: `src/domain/types.ts`
- Lire: `src/domain/onboarding.ts` (OBJECTIFS, NIVEAUX)

- [ ] **Step 1: Explorer le catalogue d'exercices**

Lire le fichier `exercices.json` pour comprendre la structure:
- Quels champs sont essentiels (mouvement, muscles, objectif, niveau, materiel, alternatif)
- Comment les exercices sont-ils classés pour l'objectif
- Les variantes et alternatives existantes

- [ ] **Step 2: Documenter la structure des types**

Identifier les types nécessaires:
- `Objectif` enum
- `Level` enum
- `Disponibilite` type
- `Exercise` type
- `Programme` type

---

### Task 2: Créer les tests unitaires pour la génération

**Files:**
- Créer: `src/domain/__tests__/programmes.test.ts`

- [ ] **Step 1: Écrire le test de génération de base**

```typescript
describe('genererProgrammeAvecExercices', () => {
  it('génère un programme avec exercices pour un objectif donne', () => {
    // Test avec objectif 'prise_de_masse', niveau 'debutant'
    // Vérifier que le programme est valide
    // Vérifier que les exercices correspondent à l'objectif
  });
});
```

- [ ] **Step 2: Écrire le test sans matériel**

```typescript
it('génère un programme avec poids du corps quand pas de matériel', () => {
  // Test avec materiel = { poids_du_corps: false, haltères: false, ... }
  // Vérifier que les exercices utilisent poids_du_corps
});
```

- [ ] **Step 3: Exécuter les tests et vérifier qu'ils échouent**

Run: `npm test src/domain/__tests__/programmes.test.ts`
Expected: FAIL - function not implemented

---

### Task 3: Implémenter la fonction de génération

**Files:**
- Modifier: `src/domain/programmes.ts`

- [ ] **Step 1: Implémenter la fonction `genererProgrammeAvecExercices`**

Signature attendue:
```typescript
export function genererProgrammeAvecExercices(
  objectif: Objectif,
  niveau: Level,
  jours: number,
  materiel: Disponibilite,
  catalogue: Catalogue
): Programme
```

Logique:
1. Sélectionner les exercices du catalogue correspondant à l'objectif et niveau
2. Pour chaque jour/seance, ajouter 3-5 exercices
3. Garantir qu'il y a au moins 1 exercice par séance
4. Retourner un programme valide

- [ ] **Step 2: Exécuter les tests et vérifier qu'ils passent**

Run: `npm test src/domain/__tests__/programmes.test.ts`
Expected: PASS

---

### Task 4: Ajouter les chaînes i18n

**Files:**
- Modifier: `src/i18n/fr.ts`

- [ ] **Step 1: Ajouter les traductions nécessaires**

Ajouter:
```typescript
programme: {
  genererAuto: "Générer automatiquement les exercices",
  generer: "Générer",
  noMatos: "Pas de matériel ?",
  exercicesGeneres: "Exercices générés automatiquement",
}
```

- [ ] **Step 2: Vérifier la compilation i18n**

Run: `npm run typecheck`
Expected: Aucune erreur

---

### Task 5: Modifier l'éditeur de programme

**Files:**
- Modifier: `src/features/programs/ProgrammeEditor.tsx`

- [ ] **Step 1: Analyser la structure actuelle de ProgrammeEditor**

Comprendre:
- Comment le programme est créé (`nouveauProgramme()`)
- L'état du formulaire (objectifs, niveaux, jours, materiel)
- Où placer le bouton de génération

- [ ] **Step 2: Ajouter le bouton de génération automatique**

Intégrer:
- Bouton "Générer automatiquement les exercices"
- Appel à `genererProgrammeAvecExercices` avec les paramètres du formulaire
- Mise à jour de l'état du programme avec les exercices générés

- [ ] **Step 3: Vérifier le fonctionnement dans l'interface**

Run: `npm run dev` et tester manuellement

---

### Task 6: Tests d'intégration et vérification finale

- [ ] **Step 1: Exécuter tous les tests**

Run: `npm test`
Expected: Tous les tests passent

- [ ] **Step 2: Vérifier le typecheck**

Run: `npm run typecheck`
Expected: Aucune erreur TypeScript

- [ ] **Step 3: Vérifier le lint**

Run: `npm run lint`
Expected: Aucun problème

- [ ] **Step 4: Tester manuellement**

Lancer l'app et vérifier:
1. Création d'un nouveau programme
2. Remplissage des champs (objectif, niveau, jours)
3. Clique sur "Générer automatiquement les exercices"
4. Vérification que les exercices apparaissent dans les séances
5. Sauvegarde du programme réussit

---

### Task 7: Commit final

- [ ] **Step 1: Commit des changements**

```bash
git add src/domain/programmes.ts
git add src/domain/__tests__/programmes.test.ts
git add src/features/programs/ProgrammeEditor.tsx
git add src/i18n/fr.ts
git commit -m "feat: génération automatique d'exercices pour programmes

- Ajout de la fonction genererProgrammeAvecExercices dans le domaine
- Tests unitaires pour la génération selon objectif/niveau/matériel
- Bouton dans l'éditeur pour déclencher la génération
- Traductions i18n ajoutées

Resout: Animations, Nutrition calculer, Programme génération"
```

---

## Critères d'acceptation

1. La fonction `genererProgrammeAvecExercices` existe et est testée
2. Les tests passent (unitaires et existants)
3. L'UI affiche un bouton pour générer les exercices
4. Un programme valide est généré automatiquement
5. L'application builde sans erreur (`npm run build`)