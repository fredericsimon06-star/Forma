import type { Explication } from '@/domain/adaptation';
import { fr } from './fr';

/** Texte français d'une explication d'adaptation. `nom` convertit un identifiant d'exercice en son nom. */
export function libelleExplication(e: Explication, nom: (id: string) => string = (id) => id): string {
  const t = fr.adaptation.explications;
  const z = fr.adaptation.zones;
  switch (e.code) {
    case 'reglage_manuel':
      return t.reglage_manuel(fr.adaptation.reglages[e.reglage]);
    case 'assouplissement_ressenti':
      return t.assouplissement_ressenti;
    case 'series_plafonnees':
      return t.series_plafonnees;
    case 'echauffement_allonge':
      return t.echauffement_allonge(e.minutes);
    case 'mobilite':
      return t.mobilite(e.zones.map((x) => z[x]).join(', '));
    case 'repos_plus':
      return t.repos_plus(e.secondes);
    case 'volume_reduit':
      return t.volume_reduit(e.pourcent);
    case 'variante_confort':
      return t.variante_confort(nom(e.exerciseId));
    case 'variante_sans_impact':
      return t.variante_sans_impact(nom(e.exerciseId));
    case 'variante_zone_gene':
      return t.variante_zone_gene(z[e.zone], nom(e.exerciseId));
    case 'sans_alternative':
      return t.sans_alternative(nom(e.exerciseId));
    case 'equilibre_ajoute':
      return t.equilibre_ajoute(nom(e.exerciseId));
    case 'seance_raccourcie':
      return t.seance_raccourcie(e.exercices);
    case 'recuperation':
      return t.recuperation(e.heures);
    case 'conseil_professionnel':
      return t.conseil_professionnel(z[e.zone]);
  }
}
