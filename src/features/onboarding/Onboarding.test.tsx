import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Onboarding } from './Onboarding';
import { db } from '@/data/db';
import { fr } from '@/i18n/fr';
import { useProfil } from '@/stores/profile';

type User = ReturnType<typeof userEvent.setup>;

function monter(): User {
  render(
    <MemoryRouter initialEntries={['/bienvenue']}>
      <Routes>
        <Route path="/bienvenue" element={<Onboarding />} />
        <Route path="/" element={<p>ACCUEIL</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup();
}
const continuer = () => screen.getByRole('button', { name: fr.onboarding.continuer });

async function jusquAuProfil(u: User) {
  await u.click(screen.getByRole('radio', { name: /Prise de muscle/ }));
  await u.click(continuer());
  await u.click(screen.getByRole('radio', { name: /Intermédiaire/ }));
  await u.click(continuer());
  await u.click(screen.getByRole('checkbox', { name: /Haltères/ }));
  await u.click(continuer());
}
async function saisirAnnee(u: User, annee: number) {
  await u.type(screen.getByLabelText(fr.onboarding.profil.annee), String(annee));
}

beforeEach(async () => {
  await db.effacerTout();
  localStorage.clear();
  useProfil.setState({ profil: undefined, statut: 'chargement' });
});

describe('Onboarding', () => {
  it('bloque « Continuer » tant qu’aucun objectif n’est choisi', () => {
    monter();
    expect(continuer()).toBeDisabled();
  });

  it('parcours complet : enregistre le profil et propose un programme', async () => {
    const u = monter();
    await jusquAuProfil(u);
    await saisirAnnee(u, 1985);
    await u.click(continuer());
    await u.click(screen.getByRole('button', { name: fr.onboarding.parq.passer }));
    expect(screen.getByText(fr.nomsProgrammes.full_body_3j)).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: fr.onboarding.commencer }));
    expect(await screen.findByText('ACCUEIL')).toBeInTheDocument();
    expect(await db.profile.get('moi')).toMatchObject({
      anneeNaissance: 1985,
      level: 'intermediaire',
      objectif: 'prise_de_muscle',
      seancesParSemaine: 3,
      dureeMin: 45,
      parqAlerte: false,
    });
  });

  it('refuse un utilisateur de moins de 18 ans et n’enregistre rien', async () => {
    const u = monter();
    await jusquAuProfil(u);
    await saisirAnnee(u, new Date().getFullYear() - 16);
    await u.click(continuer());
    expect(screen.getByRole('heading', { name: fr.onboarding.mineur.titre })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: fr.onboarding.passer })).not.toBeInTheDocument();
    expect(await db.profile.count()).toBe(0);
    expect(localStorage.length).toBe(0);
  });

  it('permet de corriger une année de naissance saisie par erreur', async () => {
    const u = monter();
    await jusquAuProfil(u);
    await saisirAnnee(u, new Date().getFullYear() - 16);
    await u.click(continuer());
    await u.click(screen.getByRole('button', { name: fr.onboarding.mineur.corriger }));
    expect(screen.getByLabelText(fr.onboarding.profil.annee)).toHaveValue('');
  });

  it('questionnaire santé : une réponse « oui » affiche l’avis médical et est retenue', async () => {
    const u = monter();
    await jusquAuProfil(u);
    await saisirAnnee(u, 1975);
    await u.click(continuer());
    await u.click(screen.getAllByRole('radio', { name: fr.onboarding.parq.oui })[0]!);
    expect(screen.getByRole('status')).toHaveTextContent('avis d’un médecin');
    await u.click(screen.getByRole('button', { name: fr.onboarding.parq.voirRecap }));
    await u.click(screen.getByRole('button', { name: fr.onboarding.commencer }));
    await screen.findByText('ACCUEIL');
    expect((await db.profile.get('moi'))?.parqAlerte).toBe(true);
  });

  it('« Passer » mène à l’accueil sans rien enregistrer', async () => {
    const u = monter();
    await u.click(screen.getByRole('button', { name: fr.onboarding.passer }));
    expect(await screen.findByText('ACCUEIL')).toBeInTheDocument();
    expect(await db.profile.count()).toBe(0);
    expect(localStorage.getItem('forma.onboardingPasse')).toBe('1');
  });
});
