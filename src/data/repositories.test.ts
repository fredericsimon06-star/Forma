import { FormaDB } from './db';
import { createLocalProfileRepository, MineurRefuseError } from './repositories';
import type { Profile } from '@/domain/types';

const base = (annee: number): Profile => ({
  anneeNaissance: annee,
  level: 'debutant',
  materiel: ['poids_du_corps'],
  seancesParSemaine: 3,
  reglageAge: 'auto',
  theme: 'auto',
  objectif: 'remise_en_forme',
  accessoires: [],
  dureeMin: 45,
  parqAlerte: false,
});

describe('profileRepository (local)', () => {
  it('enregistre et relit un profil', async () => {
    const d = new FormaDB('test-a');
    const repo = createLocalProfileRepository(d);
    await repo.save(base(1990));
    expect((await repo.get())?.anneeNaissance).toBe(1990);
  });
  it('refuse un mineur et n’enregistre rien', async () => {
    const d = new FormaDB('test-b');
    const repo = createLocalProfileRepository(d);
    await expect(repo.save(base(new Date().getFullYear() - 16))).rejects.toBeInstanceOf(MineurRefuseError);
    expect(await repo.get()).toBeUndefined();
  });
  it('efface toutes les données', async () => {
    const d = new FormaDB('test-c');
    const repo = createLocalProfileRepository(d);
    await repo.save(base(1980));
    await d.effacerTout();
    expect(await repo.get()).toBeUndefined();
  });
});
