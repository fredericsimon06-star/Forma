/** Toutes les chaînes de l'interface. Aucun texte en dur dans les composants. */
export const fr = {
  app: {
    nom: 'FORMA',
    slogan: 'Ouvre l’app, lance ta séance, note tes charges en 5 secondes, vois ta progression.',
  },
  onglets: {
    aujourdhui: 'Aujourd’hui',
    seance: 'Séance',
    programmes: 'Programmes',
    progression: 'Progrès',
    reglages: 'Réglages',
    navigation: 'Navigation principale',
  },
  pages: {
    aujourdhui: { titre: 'Aujourd’hui', vide: 'Ta séance du jour apparaîtra ici.' },
    seance: { titre: 'Séance', vide: 'Aucune séance en cours.' },
    programmes: { titre: 'Programmes', vide: 'La bibliothèque de programmes arrive bientôt.' },
    progression: { titre: 'Progression', vide: 'Tes graphiques apparaîtront après ta première séance.' },
    reglages: { titre: 'Réglages', theme: 'Thème', clair: 'Clair', sombre: 'Sombre', auto: 'Automatique' },
  },
  commun: { chargement: 'Chargement…', erreur: 'Une erreur est survenue.' },
} as const;
