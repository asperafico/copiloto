import type { MealKey } from '@/features/meals/meals';

export type Category =
  | 'food'
  | 'cafe'
  | 'bar'
  | 'museum'
  | 'attraction'
  | 'historic'
  | 'viewpoint'
  | 'park'
  | 'hotel'
  | 'shopping';

export type Group = 'comer' | 'atracoes' | 'museus' | 'natureza' | 'hoteis' | 'compras';

export type Diet = 'vegetariano' | 'vegano' | 'sem_gluten' | 'halal';

/** A point in the week: day 0 = Sunday (same convention as Google Places and JS Date). */
export interface WeekPoint {
  day: number;
  hour: number;
  minute: number;
}

/**
 * Normalised opening hours. `always` = open 24/7. `periods` follow the Google
 * Places shape. `raw` keeps an OSM `opening_hours` string we do not parse.
 */
export interface OpeningHours {
  always?: boolean;
  periods?: { open: WeekPoint; close?: WeekPoint }[];
  raw?: string;
}

export interface Place {
  id: string;
  source: 'google' | 'osm' | 'demo';
  name: string;
  cat: Category;
  lat: number;
  lon: number;
  /** Meals served; only meaningful for the "comer" group. */
  meals: MealKey[];
  /** Canonical cuisine keys (SPEC §6.2), e.g. "italiana". */
  cuisines: string[];
  /** Human-readable cuisine / type, e.g. "Restaurante italiano". */
  cuisineLabel?: string;
  price?: number;
  rating?: number;
  hours?: OpeningHours;
  photoRef?: string;
  wiki?: string;
  tags: string[];
  diet: Diet[];
  kids: boolean;
  iconic: boolean;
  desc?: string;
}

export interface CategoryInfo {
  label: string;
  emoji: string;
  color: string;
  group: Group;
}

export const CATS: Record<Category, CategoryInfo> = {
  food: { label: 'Restaurante', emoji: '🍽️', color: '#ff7a59', group: 'comer' },
  cafe: { label: 'Café / Padaria', emoji: '☕', color: '#d9925b', group: 'comer' },
  bar: { label: 'Bar', emoji: '🍸', color: '#e2557a', group: 'comer' },
  museum: { label: 'Museu', emoji: '🏛️', color: '#a77bff', group: 'museus' },
  attraction: { label: 'Atração', emoji: '⭐', color: '#8f6bff', group: 'atracoes' },
  historic: { label: 'Histórico', emoji: '🏰', color: '#b38b5d', group: 'atracoes' },
  viewpoint: { label: 'Mirante', emoji: '🌄', color: '#46c46c', group: 'natureza' },
  park: { label: 'Parque', emoji: '🌳', color: '#3fae5e', group: 'natureza' },
  hotel: { label: 'Hotel', emoji: '🏨', color: '#35c2e0', group: 'hoteis' },
  shopping: { label: 'Compras', emoji: '🛍️', color: '#f25fa8', group: 'compras' },
};

export const GROUPS: Record<Group, string> = {
  comer: '🍽️ Comer',
  atracoes: '⭐ Atrações',
  museus: '🏛️ Museus',
  natureza: '🌳 Natureza',
  hoteis: '🏨 Hotéis',
  compras: '🛍️ Compras',
};

export const groupOf = (place: Pick<Place, 'cat'>): Group => CATS[place.cat].group;

export const isFoodPlace = (place: Pick<Place, 'cat'>): boolean => groupOf(place) === 'comer';
