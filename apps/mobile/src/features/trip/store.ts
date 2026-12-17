import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Place } from '@/features/places/types';
import { zustandStorage } from '@/lib/storage';

interface TripState {
  /** Places the user approved, in the order they were added. */
  items: Place[];
  /** Returns false when the place was already in the trip. */
  add: (place: Place) => boolean;
  remove: (id: string) => void;
  clear: () => void;
}

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (place) => {
        if (get().items.some((item) => item.id === place.id)) return false;
        set((state) => ({ items: [...state.items, place] }));
        return true;
      },
      remove: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'trip', storage: createJSONStorage(() => zustandStorage) },
  ),
);
