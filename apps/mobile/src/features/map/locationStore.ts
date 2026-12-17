import { create } from 'zustand';

import { bearing, dist, type LatLon } from '@/lib/geo';

export type LocationPermission = 'unknown' | 'granted' | 'denied';

export interface Fix {
  position: LatLon;
  /** Degrees clockwise from north reported by the GPS, when valid. */
  heading: number | null;
  /** Metres per second reported by the GPS, when valid. */
  speed: number | null;
  timestamp: number;
}

interface LocationState {
  permission: LocationPermission;
  position: LatLon | null;
  heading: number;
  /** Metres per second. */
  speed: number;
  anchor: { position: LatLon; timestamp: number } | null;
  setPermission: (permission: LocationPermission) => void;
  applyFix: (fix: Fix) => void;
}

/** Driving-safety threshold (CLAUDE.md): above this, only voice and large buttons. */
export const DRIVING_KMH = 10;

export const isDrivingSpeed = (speedMs: number): boolean => speedMs * 3.6 > DRIVING_KMH;

/**
 * Derives heading and speed like the prototype: trust the GPS values when
 * present, otherwise compute them from the last point at least 8 m away.
 */
export function reduceFix(
  state: Pick<LocationState, 'heading' | 'speed' | 'anchor'>,
  fix: Fix,
): Pick<LocationState, 'position' | 'heading' | 'speed' | 'anchor'> {
  let { heading, speed } = state;
  const anchor = state.anchor;
  const validHeading = fix.heading != null && !Number.isNaN(fix.heading) && fix.heading >= 0;
  const validSpeed = fix.speed != null && !Number.isNaN(fix.speed) && fix.speed >= 0;
  if (anchor) {
    const moved = dist(anchor.position, fix.position);
    const dt = (fix.timestamp - anchor.timestamp) / 1000;
    if (moved > 8) heading = validHeading ? fix.heading! : bearing(anchor.position, fix.position);
    speed = validSpeed ? fix.speed! : dt > 0 ? moved / dt : 0;
  } else if (validSpeed) {
    speed = fix.speed!;
  }
  const nextAnchor =
    !anchor || dist(anchor.position, fix.position) > 8
      ? { position: fix.position, timestamp: fix.timestamp }
      : anchor;
  return { position: fix.position, heading, speed, anchor: nextAnchor };
}

export const useLocationStore = create<LocationState>()((set) => ({
  permission: 'unknown',
  position: null,
  heading: 0,
  speed: 0,
  anchor: null,
  setPermission: (permission) => set({ permission }),
  applyFix: (fix) => set((state) => reduceFix(state, fix)),
}));
