import { fr } from '@/i18n/fr';

interface Props {
  gifUrl: string;
  nom: string;
}

export function AnimationExercice({ gifUrl, nom }: Props) {
  return (
    <div className="carte mb-4 relative aspect-video overflow-hidden rounded-xl bg-texte/5">
      <img
        src={gifUrl}
        alt={`${fr.exercices.fiche.animation} ${nom}`}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </div>
  );
}