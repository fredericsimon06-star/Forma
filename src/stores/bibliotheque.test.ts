import { db } from '@/data/db';
import { PROGRAMMES_SEED } from '@/data/seed';
import { brouillonExerciceVide } from '@/domain/exercices';
import { ExerciceUtiliseError, useBibliotheque } from './bibliotheque';

const brouillon = () => ({
  ...brouillonExerciceVide(),
  nom: 'Pompes archer',
  muscles: ['pectoraux' as const],
  mouvement: 'poussee_horizontale' as const,
});
const store = () => useBibliotheque.getState();

beforeEach(async () => {
  await db.effacerTout();
  useBibliotheque.setState({ statut: 'chargement', exercicesPerso: [], fiches: {}, programmesPerso: [] });
});

describe('store bibliothèque', () => {
  it('charge les données enregistrées', async () => {
    const e = await store().creerExercice(brouillon());
    await store().sauverFiche({ exerciseId: 'pompes', note: 'ok' });
    await store().dupliquerProgramme(PROGRAMMES_SEED[0]!);
    useBibliotheque.setState({ statut: 'chargement', exercicesPerso: [], fiches: {}, programmesPerso: [] });
    await store().charger();
    expect(store().statut).toBe('pret');
    expect(store().exercicesPerso.map((x) => x.id)).toEqual([e.id]);
    expect(store().fiches.pompes?.note).toBe('ok');
    expect(store().programmesPerso).toHaveLength(1);
  });

  it('crée un exercice personnalisé', async () => {
    const e = await store().creerExercice(brouillon());
    expect(e.personnalise).toBe(true);
    expect(store().exercicesPerso).toHaveLength(1);
    expect(await db.exercises.count()).toBe(1);
  });

  it('refuse un exercice invalide sans rien enregistrer', async () => {
    await expect(store().creerExercice({ ...brouillon(), nom: '' })).rejects.toThrow();
    expect(store().exercicesPerso).toHaveLength(0);
    expect(await db.exercises.count()).toBe(0);
  });

  it('enregistre puis efface une fiche (note et lien vidéo)', async () => {
    await store().sauverFiche({ exerciseId: 'pompes', videoUrl: 'https://exemple.fr/v' });
    expect(store().fiches.pompes?.videoUrl).toBe('https://exemple.fr/v');
    await store().sauverFiche({ exerciseId: 'pompes', videoUrl: '' });
    expect(store().fiches.pompes).toBeUndefined();
  });

  it('refuse un lien vidéo dangereux et garde l’état précédent', async () => {
    await store().sauverFiche({ exerciseId: 'pompes', note: 'ok' });
    await expect(
      store().sauverFiche({ exerciseId: 'pompes', videoUrl: 'javascript:alert(1)' }),
    ).rejects.toThrow();
    expect(store().fiches.pompes).toEqual({ exerciseId: 'pompes', note: 'ok' });
  });

  it('duplique un programme du catalogue en programme personnalisé', async () => {
    const copie = await store().dupliquerProgramme(PROGRAMMES_SEED[0]!);
    expect(copie.personnalise).toBe(true);
    expect(copie.id).toMatch(/^perso_/);
    expect(copie.nom).toContain('(copie)');
    expect(await db.programs.count()).toBe(1);
  });

  it('enregistre une modification de programme et la valide', async () => {
    const copie = await store().dupliquerProgramme(PROGRAMMES_SEED[0]!);
    const modifie = await store().enregistrerProgramme({ ...copie, nom: 'Mon plan' });
    expect(modifie.nom).toBe('Mon plan');
    expect(store().programmesPerso).toHaveLength(1);
    await expect(store().enregistrerProgramme({ ...copie, nom: ' ' })).rejects.toThrow();
    expect(store().programmesPerso[0]?.nom).toBe('Mon plan');
  });

  it('accepte un programme qui utilise un exercice personnalisé', async () => {
    const e = await store().creerExercice(brouillon());
    const copie = await store().dupliquerProgramme(PROGRAMMES_SEED[0]!);
    const p = structuredClone(copie);
    p.seances[0]!.items[0]!.exerciseId = e.id;
    expect((await store().enregistrerProgramme(p)).seances[0]!.items[0]!.exerciseId).toBe(e.id);
  });

  it('empêche de supprimer un exercice utilisé par un programme personnalisé', async () => {
    const e = await store().creerExercice(brouillon());
    const copie = await store().dupliquerProgramme(PROGRAMMES_SEED[0]!);
    const p = structuredClone(copie);
    p.seances[0]!.items[0]!.exerciseId = e.id;
    await store().enregistrerProgramme({ ...p, nom: 'Utilise perso' });
    const erreur = await store()
      .supprimerExercice(e.id)
      .catch((x: unknown) => x);
    expect(erreur).toBeInstanceOf(ExerciceUtiliseError);
    expect((erreur as ExerciceUtiliseError).programmes).toEqual(['Utilise perso']);
    expect(store().exercicesPerso).toHaveLength(1);
  });

  it('supprime un exercice libre et sa fiche', async () => {
    const e = await store().creerExercice(brouillon());
    await store().sauverFiche({ exerciseId: e.id, note: 'x' });
    await store().supprimerExercice(e.id);
    expect(store().exercicesPerso).toEqual([]);
    expect(store().fiches[e.id]).toBeUndefined();
  });

  it('supprime un programme personnalisé', async () => {
    const copie = await store().dupliquerProgramme(PROGRAMMES_SEED[0]!);
    await store().supprimerProgramme(copie.id);
    expect(store().programmesPerso).toEqual([]);
    expect(await db.programs.count()).toBe(0);
  });
});
