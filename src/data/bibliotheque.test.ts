import { FormaDB } from './db';
import { createLocalBibliothequeRepository, FicheInvalideError, NOTE_MAX } from './bibliotheque';
import { construireCatalogue } from './catalogue';
import { EXERCICES_SEED, PROGRAMMES_SEED } from './seed';
import { brouillonExerciceVide, construireExercicePerso } from '@/domain/exercices';
import { dupliquerProgramme } from '@/domain/programmes';

const nouveau = (nom: string) => {
  const d = new FormaDB(`bib-${nom}-${Math.random()}`);
  return { d, repo: createLocalBibliothequeRepository(d) };
};
const exo = () =>
  construireExercicePerso({
    ...brouillonExerciceVide(),
    nom: 'Pompes archer',
    muscles: ['pectoraux'],
    mouvement: 'poussee_horizontale',
  });

describe('exercices personnalisés', () => {
  it('s’enregistrent et se relisent, marqués personnalisés', async () => {
    const { repo } = nouveau('exo');
    const e = exo();
    await repo.sauverExercice(e);
    expect(await repo.exercicesPerso()).toEqual([
      expect.objectContaining({ id: e.id, nom: 'Pompes archer', personnalise: true }),
    ]);
  });
  it('refuse un exercice invalide', async () => {
    const { repo } = nouveau('exo-invalide');
    await expect(repo.sauverExercice({ ...exo(), nom: '' })).rejects.toThrow();
    expect(await repo.exercicesPerso()).toEqual([]);
  });
  it('la suppression retire aussi la fiche perso', async () => {
    const { repo } = nouveau('exo-suppr');
    const e = exo();
    await repo.sauverExercice(e);
    await repo.sauverFiche({ exerciseId: e.id, note: 'à travailler' });
    await repo.supprimerExercice(e.id);
    expect(await repo.exercicesPerso()).toEqual([]);
    expect(await repo.fiches()).toEqual([]);
  });
});

describe('fiches personnelles (note et lien vidéo)', () => {
  it('enregistre la note et le lien nettoyés', async () => {
    const { repo } = nouveau('fiche');
    await repo.sauverFiche({
      exerciseId: 'pompes',
      note: '  3 x 12 lundi  ',
      videoUrl: ' https://exemple.fr/v ',
    });
    expect(await repo.fiches()).toEqual([
      { exerciseId: 'pompes', note: '3 x 12 lundi', videoUrl: 'https://exemple.fr/v' },
    ]);
  });
  it('met à jour puis supprime une fiche devenue vide', async () => {
    const { repo } = nouveau('fiche-vide');
    await repo.sauverFiche({ exerciseId: 'pompes', note: 'a' });
    await repo.sauverFiche({ exerciseId: 'pompes', note: 'b' });
    expect(await repo.fiches()).toHaveLength(1);
    await repo.sauverFiche({ exerciseId: 'pompes', note: ' ', videoUrl: '' });
    expect(await repo.fiches()).toEqual([]);
  });
  it.each([
    ['lien javascript', { videoUrl: 'javascript:alert(1)' }, 'videoUrl'],
    ['lien non http', { videoUrl: 'ftp://exemple.fr' }, 'videoUrl'],
    ['note trop longue', { note: 'x'.repeat(NOTE_MAX + 1) }, 'note'],
  ] as const)('refuse : %s', async (_nom, patch, champ) => {
    const { repo } = nouveau('fiche-refus');
    const erreur = await repo.sauverFiche({ exerciseId: 'pompes', ...patch }).catch((e: unknown) => e);
    expect(erreur).toBeInstanceOf(FicheInvalideError);
    expect((erreur as FicheInvalideError).champ).toBe(champ);
    expect(await repo.fiches()).toEqual([]);
  });
});

describe('programmes personnalisés', () => {
  it('s’enregistrent, se modifient et se suppriment', async () => {
    const { repo } = nouveau('prog');
    const p = dupliquerProgramme(PROGRAMMES_SEED[0]!, 'perso_1', 'Mon plan');
    await repo.sauverProgramme(p);
    await repo.sauverProgramme({ ...p, nom: 'Mon plan v2' });
    expect((await repo.programmesPerso()).map((x) => x.nom)).toEqual(['Mon plan v2']);
    await repo.supprimerProgramme('perso_1');
    expect(await repo.programmesPerso()).toEqual([]);
  });
});

describe('effacement total', () => {
  it('supprime aussi les données de la bibliothèque', async () => {
    const { d, repo } = nouveau('effacer');
    await repo.sauverExercice(exo());
    await repo.sauverFiche({ exerciseId: 'pompes', note: 'x' });
    await repo.sauverProgramme(dupliquerProgramme(PROGRAMMES_SEED[0]!, 'perso_1'));
    await d.effacerTout();
    expect(await repo.exercicesPerso()).toEqual([]);
    expect(await repo.fiches()).toEqual([]);
    expect(await repo.programmesPerso()).toEqual([]);
  });
});

describe('construireCatalogue', () => {
  it('fusionne seed et exercices perso, et applique le lien vidéo choisi', () => {
    const e = exo();
    const c = construireCatalogue(EXERCICES_SEED, [e], {
      pompes: { exerciseId: 'pompes', videoUrl: 'https://exemple.fr/p', note: 'n' },
    });
    expect(Object.keys(c)).toHaveLength(EXERCICES_SEED.length + 1);
    expect(c[e.id]?.nom).toBe('Pompes archer');
    expect(c.pompes?.videoUrl).toBe('https://exemple.fr/p');
    expect(c.squat_chaise?.videoUrl).toBeUndefined();
    expect(EXERCICES_SEED.find((x) => x.id === 'pompes')?.videoUrl).toBeUndefined();
  });
});
