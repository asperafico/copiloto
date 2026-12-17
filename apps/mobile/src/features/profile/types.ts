import type { Diet, Group } from '@/features/places/types';

export type AgeBand = 'crianca' | 'jovem' | 'adulto' | 'senior';
export type TravelWith = 'sozinho' | 'casal' | 'familia' | 'amigos' | 'negocios';
export type RadiusPref = 'curto' | 'medio' | 'longo';

export interface Consents {
  location: boolean;
  backgroundLocation: boolean;
  learnUsage: boolean;
  learnRoutine: boolean;
  voice: boolean;
}

export interface Profile {
  ageBand: AgeBand;
  travelWith: TravelWith;
  interests: string[];
  /** 1 ($) to 4 ($$$$). */
  budget: number;
  diet: Diet | 'nenhuma';
  consents: Consents;
  alertGroups: Group[];
  radius: RadiusPref;
  /** Announce places automatically when passing by. */
  autoNarrate: boolean;
  onboarded: boolean;
}

export const DEFAULT_PROFILE: Profile = {
  ageBand: 'adulto',
  travelWith: 'casal',
  interests: ['arte', 'historia', 'gastronomia'],
  budget: 3,
  diet: 'nenhuma',
  consents: {
    location: false,
    backgroundLocation: false,
    learnUsage: false,
    learnRoutine: false,
    voice: true,
  },
  alertGroups: ['comer', 'atracoes', 'museus', 'natureza', 'hoteis', 'compras'],
  radius: 'medio',
  autoNarrate: true,
  onboarded: false,
};

export const AGE_OPTIONS: readonly (readonly [AgeBand, string])[] = [
  ['crianca', '👶 Com crianças pequenas'],
  ['jovem', '🧑 18–30'],
  ['adulto', '🧑‍💼 30–59'],
  ['senior', '🧓 60+'],
];

export const WITH_OPTIONS: readonly (readonly [TravelWith, string])[] = [
  ['sozinho', 'Sozinho'],
  ['casal', 'Casal'],
  ['familia', 'Família'],
  ['amigos', 'Amigos'],
  ['negocios', 'Negócios'],
];

export const INTEREST_OPTIONS: readonly (readonly [string, string])[] = [
  ['arte', '🎨 Arte'],
  ['historia', '📜 História'],
  ['cultura', '🎭 Cultura'],
  ['gastronomia', '🍽️ Gastronomia'],
  ['natureza', '🌳 Natureza'],
  ['compras', '🛍️ Compras'],
  ['vida_noturna', '🍸 Vida noturna'],
  ['arquitetura', '🏛️ Arquitetura'],
  ['esportes', '⚽ Esportes'],
  ['fotografia', '📷 Fotografia'],
  ['cinema', '🎬 Cinema'],
  ['carros', '🚗 Carros'],
];

export const BUDGET_OPTIONS: readonly (readonly [number, string])[] = [
  [1, '$ econômico'],
  [2, '$$ médio'],
  [3, '$$$ alto'],
  [4, '$$$$ luxo'],
];

export const DIET_OPTIONS: readonly (readonly [Profile['diet'], string])[] = [
  ['nenhuma', 'Sem restrição'],
  ['vegetariano', 'Vegetariano'],
  ['vegano', 'Vegano'],
  ['sem_gluten', 'Sem glúten'],
  ['halal', 'Halal'],
];
