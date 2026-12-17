import { create } from 'zustand';

import type { Side } from '@/lib/geo';

export interface NarrationLogEntry {
  time: string;
  name: string;
  side: Side;
}

interface NarrationState {
  /** Places already narrated on this trip (each one is narrated once). */
  announced: string[];
  /** On the narration clock (device time, or simulated time in the simulator). */
  lastAnnounceAt: number;
  /** Narration attached to the open place card, if it was opened automatically. */
  current: { placeId: string; side: Side; text: string } | null;
  log: NarrationLogEntry[];
  street: string;
  city: string;
  announce: (entry: {
    placeId: string;
    side: Side;
    text: string;
    clockMs: number;
    log: NarrationLogEntry;
  }) => void;
  markQuiet: (clockMs: number) => void;
  setStreet: (street: string, city?: string) => void;
  resetTrip: (preAnnounced?: string[]) => void;
}

export const useNarrationStore = create<NarrationState>()((set) => ({
  announced: [],
  lastAnnounceAt: -Infinity,
  current: null,
  log: [],
  street: '',
  city: '',
  announce: ({ placeId, side, text, clockMs, log }) =>
    set((state) => ({
      announced: [...state.announced, placeId],
      lastAnnounceAt: clockMs,
      current: { placeId, side, text },
      log: [log, ...state.log].slice(0, 30),
    })),
  markQuiet: (clockMs) => set({ lastAnnounceAt: clockMs }),
  setStreet: (street, city) => set((state) => ({ street, city: city ?? state.city })),
  resetTrip: (preAnnounced = []) =>
    set({ announced: preAnnounced, lastAnnounceAt: -Infinity, current: null, log: [] }),
}));
