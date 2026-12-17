import { create } from 'zustand';

import { dist, type LatLon } from '@/lib/geo';

import type { Group, Place } from './types';

const KEEP_WITHIN_M = 4000;
const MAX_PLACES = 600;

/** Merges fresh places into the loaded set, dropping far-away ones (as in the prototype). */
export function mergePlaces(
  current: readonly Place[],
  fresh: readonly Place[],
  around: LatLon,
): Place[] {
  const byId = new Map<string, Place>();
  for (const place of current) {
    if (dist(around, [place.lat, place.lon]) < KEEP_WITHIN_M) byId.set(place.id, place);
  }
  for (const place of fresh) byId.set(place.id, place);
  return Array.from(byId.values()).slice(-MAX_PLACES);
}

/** Refetch when the user moved more than 45% of the fetch radius (min 15 s apart). */
export function shouldFetch(input: {
  position: LatLon;
  radius: number;
  lastCenter: LatLon | null;
  lastAt: number;
  now: number;
}): boolean {
  if (!input.lastCenter) return true;
  if (input.now - input.lastAt < 15_000) return false;
  return dist(input.lastCenter, input.position) >= input.radius * 0.45;
}

export const fetchRadius = (speedMs: number): number => (speedMs > 8 ? 2500 : 1500);

export type PlacesStatus = 'unconfigured' | 'waiting-location' | 'loading' | 'error' | 'ready';

interface PlacesState {
  places: Place[];
  status: PlacesStatus;
  selectedId: string | null;
  /** Who opened the card: the user ('manual') or an automatic narration ('auto'). */
  selectedSource: 'manual' | 'auto';
  selectedAt: number;
  filter: Group | 'todos';
  addPlaces: (fresh: readonly Place[], around: LatLon) => void;
  select: (id: string | null, source?: 'manual' | 'auto') => void;
  setPlaces: (places: readonly Place[]) => void;
  setStatus: (status: PlacesStatus) => void;
  setFilter: (filter: Group | 'todos') => void;
}

export const usePlacesStore = create<PlacesState>()((set) => ({
  places: [],
  status: 'waiting-location',
  selectedId: null,
  selectedSource: 'manual',
  selectedAt: 0,
  filter: 'todos',
  addPlaces: (fresh, around) =>
    set((state) => ({ places: mergePlaces(state.places, fresh, around) })),
  select: (selectedId, source = 'manual') =>
    set({ selectedId, selectedSource: source, selectedAt: Date.now() }),
  setPlaces: (places) => set({ places: [...places], selectedId: null }),
  setStatus: (status) => set({ status }),
  setFilter: (filter) => set({ filter }),
}));
