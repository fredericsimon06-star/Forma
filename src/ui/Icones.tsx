import type { ReactNode, SVGProps } from 'react';

/** Icônes linéaires originales (24 × 24, trait de 2 px, héritent de la couleur du texte). */
function Icone({ children, ...p }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...p}
    >
      {children}
    </svg>
  );
}

export const IconeAujourdhui = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
  </Icone>
);
export const IconeSeance = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
  </Icone>
);
export const IconeProgrammes = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
    <path d="M8 9h8M8 13h8M8 17h5" />
  </Icone>
);
export const IconeProgression = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M4 4v16h16M8 15l3-4 3 2 5-7" />
  </Icone>
);
export const IconeNutrition = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Z" />
    <path d="M12 6v6l4 2" />
  </Icone>
);
export const IconeReglages = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
    <circle cx="16" cy="7" r="2.5" />
    <circle cx="8" cy="17" r="2.5" />
  </Icone>
);
export const IconeCoche = (p: SVGProps<SVGSVGElement>) => (
  <Icone strokeWidth="3" {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icone>
);

export const IconePoidsDuCorps = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <circle cx="12" cy="5" r="2.2" />
    <path d="M12 8v6M7 10.5 12 9l5 1.5M9.5 21l2.5-7 2.5 7" />
  </Icone>
);
export const IconeElastique = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M7 5a3 3 0 1 0 0 6h10a3 3 0 1 1 0 6H7" />
    <circle cx="7" cy="19" r="0.9" />
  </Icone>
);
export const IconeBarre = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M2 12h20M5 7v10M8 9v6M16 9v6M19 7v10" />
  </Icone>
);
export const IconeMachine = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <rect x="4" y="3" width="4" height="18" rx="1" />
    <path d="M8 7h8a3 3 0 0 1 3 3v2M19 12v4M17 16h4" />
  </Icone>
);
export const IconeLest = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M8 6h8l3 14H5L8 6Z" />
    <path d="M10 6a2 2 0 1 1 4 0M12 11v4M10 13h4" />
  </Icone>
);
export const IconeRecherche = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <circle cx="11" cy="11" r="6" />
    <path d="m20 20-4-4" />
  </Icone>
);
export const IconePoignee = (p: SVGProps<SVGSVGElement>) => (
  <Icone {...p}>
    <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth="3" />
  </Icone>
);
