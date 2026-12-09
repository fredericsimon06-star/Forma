import { create } from 'zustand';

/** YYYY-MM-DD, locale-independent (UTC). */
export function dateAujourdhui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface State {
  /** Identifiant du programme actif, ou undefined si aucun. */
  programmeId?: string;
  /** Date de la séance en cours (YYYY-MM-DD). */
  date: string;
  /** Indice de semaine dans le cycle (0..3). */
  weekIndex: number;
  activer: (programmeId: string, date?: string) => void;
  changerDate: (date: string) => void;
  reinitialiser: () => void;
}

export const useProgrammeActif = create<State>((set) => ({
  programmeId: undefined,
  date: dateAujourdhui(),
  weekIndex: 0,
  activer: (programmeId, date) =>
    set({ programmeId, date: date ?? dateAujourdhui(), weekIndex: 0 }),
  changerDate: (date) => set({ date }),
  reinitialiser: () => set({ programmeId: undefined, date: dateAujourdhui(), weekIndex: 0 }),
}));