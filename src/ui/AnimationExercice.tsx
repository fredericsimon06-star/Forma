import { fr } from '@/i18n/fr';
import { useState, useEffect, useRef } from 'react';

interface Props {
  gifUrl: string;
  nom: string;
}

/** Animation GIF avec fallback local rapide (CDN gymvisual inaccessible). */
export function AnimationExercice({ gifUrl, nom }: Props) {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  // Fallback local après 3s si CDN ne répond pas (évite l'attente bloquante)
  useEffect(() => {
    timeoutRef.current = setTimeout(() => {
      if (isLoading) setImageError(true);
    }, 3000);
    return () => clearTimeout(timeoutRef.current);
  }, [isLoading]);

  return (
    <div className="carte mb-4 relative aspect-video overflow-hidden rounded-xl bg-texte/5">
      {!imageError && (
        <img
          src={gifUrl}
          alt={`${fr.exercices.fiche.animation} ${nom}`}
          className={`w-full h-full object-cover ${isLoading ? 'opacity-50' : 'opacity-100'} transition-opacity duration-300`}
          loading="lazy"
          onError={() => setImageError(true)}
          onLoad={() => {
            setIsLoading(false);
            clearTimeout(timeoutRef.current);
          }}
        />
      )}
      {imageError && (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-texte/5">
          <svg
            className="w-16 h-16 text-texte/30"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p className="text-texte/60 text-sm text-center px-4">
            {fr.exercices.fiche.animationIndisponible ?? 'Animation non disponible'}
          </p>
        </div>
      )}
    </div>
  );
}