import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { fr } from '@/i18n/fr';
import { useBibliotheque } from '@/stores/bibliotheque';

/** Charge les exercices et programmes personnalisés avant d'afficher les pages de la bibliothèque. */
export function AvecBibliotheque() {
  const statut = useBibliotheque((s) => s.statut);
  const charger = useBibliotheque((s) => s.charger);
  useEffect(() => {
    void charger();
  }, [charger]);
  if (statut === 'chargement') return <p>{fr.commun.chargement}</p>;
  return <Outlet />;
}
