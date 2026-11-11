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
  nomsProgrammes: {
    debutant_2j: 'Débutant 2 jours',
    full_body_3j: 'Full Body 3 jours',
    upper_lower_4j: 'Upper/Lower 4 jours',
    ppl_5_6j: 'PPL 5-6 jours',
    seche_3j: 'Sèche 3 jours',
    haut_du_corps_domicile: 'Haut du corps à domicile',
  },
  onboarding: {
    passer: 'Passer',
    precedent: 'Précédent',
    continuer: 'Continuer',
    commencer: 'Commencer',
    progression: 'Progression de la configuration',
    etape: (n: number, total: number) => `Étape ${n} sur ${total}`,
    objectif: {
      titre: 'Quel est ton objectif ?',
      options: {
        prise_de_muscle: 'Prise de muscle',
        seche: 'Sèche',
        force: 'Force',
        remise_en_forme: 'Remise en forme',
      },
    },
    niveau: {
      titre: 'Quel est ton niveau ?',
      options: {
        debutant: { label: 'Débutant', description: 'Moins de 6 mois de pratique régulière' },
        intermediaire: { label: 'Intermédiaire', description: 'De 6 mois à 2 ans de pratique' },
        confirme: { label: 'Confirmé', description: 'Plus de 2 ans, techniques bien maîtrisées' },
      },
    },
    materiel: {
      titre: 'De quel matériel disposes-tu ?',
      aide: 'Plusieurs choix possibles. Tu pourras les modifier plus tard.',
      options: {
        poids_du_corps: 'Poids du corps',
        halteres: 'Haltères',
        elastique: 'Élastiques',
        barre_traction: 'Barre de traction',
        banc: 'Banc',
        barre: 'Barre + disques',
        machine: 'Machines',
        lest: 'Lest',
      },
    },
    profil: {
      titre: 'Parle-nous un peu de toi',
      annee: 'Année de naissance',
      anneeAide: 'Seule l’année est utilisée, jamais la date complète.',
      anneeErreur: 'Saisis une année valide, par exemple 1988.',
      frequence: 'Séances par semaine',
      seances: (n: number) => `${n} séances`,
      duree: 'Durée d’une séance',
      minutes: (n: number) => `${n} min`,
    },
    parq: {
      titre: 'Un point santé rapide',
      aide: 'Facultatif. Tes réponses restent sur ton appareil.',
      questions: {
        douleur_thoracique: 'Ressens-tu une douleur dans la poitrine lorsque tu fais un effort ?',
        vertiges:
          'As-tu des vertiges qui te font perdre l’équilibre, ou t’est-il déjà arrivé de perdre connaissance ?',
        probleme_cardiaque: 'Un médecin t’a-t-il déjà parlé d’un problème cardiaque ?',
      },
      oui: 'Oui',
      non: 'Non',
      passer: 'Passer cette étape',
      voirRecap: 'Voir mon récapitulatif',
      alerte:
        'Tu as répondu « oui » à au moins une question. Avant de commencer, nous te recommandons de demander l’avis d’un médecin. FORMA ne remplace pas un avis médical.',
    },
    recap: {
      titre: 'Ton récapitulatif',
      programme: 'Programme recommandé',
      programmeAide: 'Une suggestion de départ, que tu pourras modifier à tout moment.',
      objectif: 'Objectif',
      niveau: 'Niveau',
      materiel: 'Matériel',
      rythme: 'Rythme',
      rythmeValeur: (n: number, min: number) => `${n} séances par semaine, ${min} min`,
    },
    mineur: {
      titre: 'FORMA est réservé aux personnes de 18 ans et plus',
      texte:
        'Nous n’avons enregistré aucune information. Pour l’instant, bouge à ton rythme et, si tu t’entraînes avec du matériel, fais-toi accompagner par un adulte ou un professionnel.',
      corriger: 'Corriger mon année de naissance',
    },
    erreurEnregistrement: 'Impossible d’enregistrer ton profil. Réessaie dans un instant.',
  },
} as const;
