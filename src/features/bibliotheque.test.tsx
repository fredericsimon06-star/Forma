import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/app/App';
import { db } from '@/data/db';
import type { Profile } from '@/domain/types';
import { useBibliotheque } from '@/stores/bibliotheque';
import { passerOnboarding, useProfil } from '@/stores/profile';

type User = ReturnType<typeof userEvent.setup>;

async function monter(chemin: string, profil?: Partial<Profile>): Promise<User> {
  passerOnboarding();
  if (profil) {
    await db.profile.put({
      id: 'moi',
      anneeNaissance: 1985,
      level: 'intermediaire',
      materiel: ['poids_du_corps', 'halteres', 'elastique'],
      seancesParSemaine: 3,
      reglageAge: 'auto',
      theme: 'auto',
      objectif: 'prise_de_muscle',
      accessoires: [],
      dureeMin: 60,
      parqAlerte: false,
      ...profil,
    });
  }
  window.history.pushState({}, '', chemin);
  render(<App />);
  return userEvent.setup();
}

beforeEach(async () => {
  await db.effacerTout();
  localStorage.clear();
  useProfil.setState({ profil: undefined, statut: 'chargement' });
  useBibliotheque.setState({ statut: 'chargement', exercicesPerso: [], fiches: {}, programmesPerso: [] });
});

describe('liste des programmes', () => {
  it("affiche les 10 programmes de la bibliothèque", async () => {
    await monter('/programmes');
    expect(await screen.findByText('10 résultats')).toBeInTheDocument();
    for (const nom of [
      'Full Body 3 jours',
      'Débutant 2 jours',
      'Upper/Lower 4 jours',
      'PPL 5-6 jours',
      'Sèche 3 jours',
      'Haut du corps à domicile',
      'Fessiers & abdos',
      'Glutes Focus',
      'Body Sculpt',
      'Post-Partum',
    ]) {
      expect(screen.getByRole('heading', { name: nom })).toBeInTheDocument();
    }
  });

  it('filtre par objectif, niveau, jours et durée', async () => {
    const u = await monter('/programmes');
    await screen.findByText('10 résultats');
    await u.selectOptions(screen.getByLabelText('Objectif'), 'seche');
    expect(screen.getByText('3 résultats')).toBeInTheDocument();
    await u.selectOptions(screen.getByLabelText('Niveau'), 'confirme');
    expect(screen.getByText('Aucun programme ne correspond à ces filtres.')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Réinitialiser les filtres' }));
    expect(screen.getByText('10 résultats')).toBeInTheDocument();
    await u.selectOptions(screen.getByLabelText('Jours par semaine'), '4');
    expect(screen.getByRole('heading', { name: 'Upper/Lower 4 jours' })).toBeInTheDocument();
    expect(screen.getByText('2 résultats')).toBeInTheDocument();
  });

  it('« Seulement avec mon matériel » n\'apparaît qu\'avec un profil et filtre selon le matériel', async () => {
    const u = await monter('/programmes', { materiel: ['poids_du_corps', 'elastique'] });
    await screen.findByText('10 résultats');
    await u.click(screen.getByRole('checkbox', { name: 'Seulement avec mon matériel' }));
    expect(screen.getByText('1 résultat')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Haut du corps à domicile' })).toBeInTheDocument();
  });

  it('sans profil, pas de filtre « mon matériel »', async () => {
    await monter('/programmes');
    await screen.findByText('10 résultats');
    expect(screen.queryByRole('checkbox', { name: 'Seulement avec mon matériel' })).not.toBeInTheDocument();
  });
});

describe('détail d’un programme', () => {
  it('montre le cycle de 4 semaines et les séances A/B/C', async () => {
    await monter('/programmes/full_body_3j');
    expect(await screen.findByRole('heading', { name: 'Full Body 3 jours' })).toBeInTheDocument();
    for (const n of [1, 2, 3, 4]) expect(screen.getByText(`Semaine ${n}`)).toBeInTheDocument();
    for (const s of ['Séance A', 'Séance B', 'Séance C'])
      expect(screen.getByRole('heading', { name: s })).toBeInTheDocument();
    expect(screen.queryByText('Adaptée à ton profil')).not.toBeInTheDocument();
  });

  it('adapte les séances au profil et explique pourquoi', async () => {
    const u = await monter('/programmes/full_body_3j', { anneeNaissance: new Date().getFullYear() - 65 });
    await screen.findByRole('heading', { name: 'Full Body 3 jours' });
    const badges = screen.getAllByRole('button', { name: /Adaptée à ton profil/ });
    expect(badges).toHaveLength(3);
    const echauffements = screen.getAllByText('Échauffement allongé (12 min)');
    expect(echauffements).toHaveLength(3);
    expect(echauffements[0]).not.toBeVisible();
    await u.click(badges[0]!);
    expect(echauffements[0]).toBeVisible();
    expect(echauffements[1]).not.toBeVisible();
    expect(within(echauffements[0]!.closest('div')!).getByText('Repos +30 s')).toBeVisible();
  });

  it('plage de jours : choisir le nombre de jours change le cycle', async () => {
    const u = await monter('/programmes/ppl_5_6j');
    await screen.findByRole('heading', { name: 'PPL 5-6 jours' });
    const semaine1 = () =>
      within(screen.getByText('Semaine 1').closest('li')!).getAllByText(/^(PA|TA|JA|PB|TB|JB)$/);
    expect(semaine1()).toHaveLength(5);
    await u.click(screen.getByRole('radio', { name: '6' }));
    expect(semaine1()).toHaveLength(6);
  });

  it('dupliquer ouvre l’éditeur sur une copie personnalisée', async () => {
    const u = await monter('/programmes/full_body_3j');
    await u.click(await screen.findByRole('button', { name: 'Dupliquer et modifier' }));
    expect(await screen.findByRole('heading', { name: 'Modifier le programme' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nom du programme')).toHaveValue('Full Body 3 jours (copie)');
    expect(await db.programs.count()).toBe(1);
  });

  it('programme inconnu', async () => {
    await monter('/programmes/nexiste_pas');
    expect(await screen.findByText('Ce programme n’existe pas.')).toBeInTheDocument();
  });
});

describe('créateur de programme', () => {
  async function ajouter(u: User, recherche: string, nom: string) {
    await u.click(screen.getByRole('button', { name: 'Ajouter un exercice' }));
    await u.clear(screen.getByLabelText('Rechercher un exercice'));
    await u.type(screen.getByLabelText('Rechercher un exercice'), recherche);
    await u.click(screen.getByRole('button', { name: `Ajouter ${nom}` }));
    await u.click(screen.getByRole('button', { name: 'Fermer' }));
  }
  const ordre = () =>
    screen
      .getAllByRole('button', { name: /^Déplacer /i })
      .map((b) => b.getAttribute('aria-label')!.replace(/^Déplacer | \(glisser-déposer\)$/g, ''));

  it('refuse un programme sans nom ou avec une séance vide', async () => {
    const u = await monter('/programmes/nouveau');
    await screen.findByRole('heading', { name: 'Nouveau programme' });
    await u.click(screen.getByRole('button', { name: 'Enregistrer le programme' }));
    expect(screen.getByRole('alert')).toHaveTextContent('nom d’au moins 2 caractères');
    await u.type(screen.getByLabelText('Nom du programme'), 'Mon plan');
    await u.click(screen.getByRole('button', { name: 'Enregistrer le programme' }));
    expect(screen.getByRole('alert')).toHaveTextContent('au moins un exercice');
    expect(await db.programs.count()).toBe(0);
  });

  it('crée un programme : ajout, réglages, ordre, remplacement, suppression, enregistrement', async () => {
    const u = await monter('/programmes/nouveau');
    await screen.findByRole('heading', { name: 'Nouveau programme' });
    await u.type(screen.getByLabelText('Nom du programme'), 'Mon plan');
    await ajouter(u, 'pompes', 'Pompes');
    await ajouter(u, 'squat chaise', 'Squat à la chaise');
    await ajouter(u, 'planche', 'Planche');
    expect(ordre()).toEqual(['Pompes', 'Squat à la chaise', 'Planche']);

    // réglages : séries 4 (validé à la sortie du champ)
    await u.clear(screen.getByLabelText('Séries : Pompes'));
    await u.type(screen.getByLabelText('Séries : Pompes'), '4');
    await u.tab();
    expect(screen.getByLabelText('Séries : Pompes')).toHaveValue('4');

    // ordre : boutons monter / descendre (alternative au glisser-déposer)
    await u.click(screen.getByRole('button', { name: 'Descendre Pompes' }));
    expect(ordre()).toEqual(['Squat à la chaise', 'Pompes', 'Planche']);
    await u.click(screen.getByRole('button', { name: 'Monter Planche' }));
    expect(ordre()).toEqual(['Squat à la chaise', 'Planche', 'Pompes']);
    expect(screen.getByRole('button', { name: 'Monter Squat à la chaise' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Descendre Pompes' })).toBeDisabled();

    // matériel par exercice : même mouvement, autre matériel
    await u.selectOptions(
      screen.getByLabelText('Matériel ou variante pour Pompes'),
      'developpe_sol_halteres',
    );
    expect(ordre()).toEqual(['Squat à la chaise', 'Planche', 'Développé au sol aux haltères']);

    // suppression
    await u.click(screen.getByRole('button', { name: 'Retirer Planche' }));
    expect(ordre()).toEqual(['Squat à la chaise', 'Développé au sol aux haltères']);

    await u.click(screen.getByRole('button', { name: 'Enregistrer le programme' }));
    expect(await screen.findByRole('heading', { name: 'Mon plan' })).toBeInTheDocument();
    const [p] = await db.programs.toArray();
    expect(p?.personnalise).toBe(true);
    expect(p?.seances[0]?.items.map((i) => i.exerciseId)).toEqual(['squat_chaise', 'developpe_sol_halteres']);
    expect(p?.seances[0]?.items[1]?.series).toBe(4);
  });

  it('ajoute une seconde séance', async () => {
    const u = await monter('/programmes/nouveau');
    await screen.findByRole('heading', { name: 'Nouveau programme' });
    await u.click(screen.getByRole('button', { name: /Ajouter une séance/ }));
    expect(screen.getByLabelText('Nom de la séance')).toHaveValue('Séance B');
    expect(screen.getByRole('button', { name: 'B', pressed: true })).toBeInTheDocument();
  });

  it('supprime un programme personnalisé après confirmation', async () => {
    const u = await monter('/programmes/full_body_3j');
    await u.click(await screen.findByRole('button', { name: 'Dupliquer et modifier' }));
    await screen.findByRole('heading', { name: 'Modifier le programme' });
    await u.click(screen.getByRole('button', { name: 'Enregistrer le programme' }));
    await u.click(await screen.findByRole('button', { name: 'Supprimer' }));
    await u.click(screen.getByRole('button', { name: 'Confirmer la suppression' }));
    expect(await screen.findByText('10 résultats')).toBeInTheDocument();
    expect(await db.programs.count()).toBe(0);
  });
});

describe('bibliothèque d\'exercices', () => {
  it('liste les 81 exercices et recherche par nom, muscle ou matériel', async () => {
    const u = await monter('/programmes/exercices');
    expect(await screen.findByText('81 résultats')).toBeInTheDocument();
    await u.type(screen.getByLabelText('Rechercher'), 'pectoraux');
    expect(screen.queryByText('81 résultats')).not.toBeInTheDocument();
    expect(screen.getByText('Pompes')).toBeInTheDocument();
    await u.clear(screen.getByLabelText('Rechercher'));
    await u.type(screen.getByLabelText('Rechercher'), 'haltères curl');
    expect(screen.getByText('Curl marteau')).toBeInTheDocument();
    await u.clear(screen.getByLabelText('Rechercher'));
    await u.type(screen.getByLabelText('Rechercher'), 'zzzz');
    expect(screen.getByText('Aucun exercice ne correspond.')).toBeInTheDocument();
  });

  it('filtre par matériel, muscle et mouvement', async () => {
    const u = await monter('/programmes/exercices');
    await screen.findByText('81 résultats');
    await u.selectOptions(screen.getByLabelText('Matériel'), 'elastique');
    await u.selectOptions(screen.getByLabelText('Muscle'), 'dos');
    await u.selectOptions(screen.getByLabelText('Mouvement'), 'tirage_horizontal');
    expect(screen.getByText(/Rowing à l’élastique/)).toBeInTheDocument();
    expect(screen.queryByText('Rowing barre penché')).not.toBeInTheDocument();
  });

  it('la fiche montre consignes, erreurs fréquentes et variantes', async () => {
    await monter('/programmes/exercices/pompes');
    expect(await screen.findByRole('heading', { name: 'Pompes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Consignes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Erreurs fréquentes' })).toBeInTheDocument();
    for (const lien of screen.getAllByRole('link', { name: /Pompes sur les genoux/ })) {
      expect(lien).toHaveAttribute('href', '/programmes/exercices/pompes_genoux');
    }
    expect(screen.getByText(/Aucune vidéo fournie/)).toBeInTheDocument();
  });

  it('enregistre un lien vidéo et une note, et refuse un lien dangereux', async () => {
    const u = await monter('/programmes/exercices/pompes');
    await screen.findByRole('heading', { name: 'Pompes' });
    await u.type(screen.getByLabelText('Lien vidéo'), 'javascript:alert(1)');
    await u.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByRole('alert')).toHaveTextContent('pas valide');
    expect(await db.fichesPerso.count()).toBe(0);

    await u.clear(screen.getByLabelText('Lien vidéo'));
    await u.type(screen.getByLabelText('Lien vidéo'), 'https://exemple.fr/ma-video');
    await u.type(screen.getByLabelText('Note perso'), '4 x 12 le lundi');
    await u.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Enregistré');
    const lien = screen.getByRole('link', { name: 'Voir la vidéo' });
    expect(lien).toHaveAttribute('href', 'https://exemple.fr/ma-video');
    expect(lien).toHaveAttribute('rel', 'noopener noreferrer');
    expect(await db.fichesPerso.toArray()).toEqual([
      { exerciseId: 'pompes', note: '4 x 12 le lundi', videoUrl: 'https://exemple.fr/ma-video' },
    ]);
  });

  it('crée un exercice personnalisé, le retrouve dans la liste puis le supprime', async () => {
    const u = await monter('/programmes/exercices/nouveau');
    await screen.findByRole('heading', { name: 'Nouvel exercice' });
    await u.click(screen.getByRole('button', { name: 'Créer l’exercice' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Vérifie le nom');

    await u.type(screen.getByLabelText('Nom'), 'Pompes archer');
    await u.click(screen.getByRole('checkbox', { name: 'Pectoraux' }));
    await u.type(
      screen.getByLabelText('Consignes (une par ligne)'),
      'Garde le dos droit{enter}Descends lentement',
    );
    await u.click(screen.getByRole('button', { name: 'Créer l’exercice' }));
    expect(await screen.findByRole('heading', { name: 'Pompes archer' })).toBeInTheDocument();
    expect(screen.getByText('Descends lentement')).toBeInTheDocument();
    const [e] = await db.exercises.toArray();
    expect(e).toMatchObject({
      nom: 'Pompes archer',
      personnalise: true,
      muscles: ['pectoraux'],
      consignes: ['Garde le dos droit', 'Descends lentement'],
    });

    await u.click(screen.getByRole('button', { name: 'Supprimer cet exercice' }));
    await u.click(screen.getByRole('button', { name: 'Confirmer la suppression' }));
    expect(await screen.findByText('81 résultats')).toBeInTheDocument();
    expect(await db.exercises.count()).toBe(0);
  });

  it('exercice inconnu', async () => {
    await monter('/programmes/exercices/nexiste_pas');
    expect(await screen.findByText('Cet exercice n’existe pas.')).toBeInTheDocument();
  });
});
