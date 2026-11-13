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
