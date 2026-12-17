import { useMemo } from 'react';

import { useLocationStore } from '@/features/map/locationStore';
import { hourOf, mealKey, type MealKey } from '@/features/meals/meals';
import { useClock } from '@/lib/clock';
import { usePlacesStore } from '@/features/places/store';
import type { Place } from '@/features/places/types';
import { useProfile } from '@/features/profile/store';
import { DEMO_ROUTE } from '@/features/simulator/demoData';
import { useSimulatorStore } from '@/features/simulator/store';
import type { LatLon } from '@/lib/geo';

import { mealOptions, ranked, type Ranked, type RouteProgress } from './score';

export interface RankingContext {
  now: Date;
  hour: number;
  meal: MealKey;
  position: LatLon | null;
  places: Place[];
  rank: (filter?: (place: Place) => boolean, limit?: number) => Ranked[];
  mealTop3: () => Ranked[];
}

/** Everything the lists need to rank places for the current time, profile and position. */
export function useRanking(): RankingContext {
  const now = useClock();
  const places = usePlacesStore((s) => s.places);
  const position = useLocationStore((s) => s.position);
  const profile = useProfile();
  // In the simulator there is a route, so places still ahead rank higher (SPEC §5).
  const simProgress = useSimulatorStore((s) =>
    s.active ? Math.round(s.travelled / 100) * 100 : null,
  );
  const hour = hourOf(now);
  const meal = mealKey(hour);

  return useMemo(() => {
    const route: RouteProgress | null =
      simProgress === null
        ? null
        : { points: DEMO_ROUTE.points, cumulative: DEMO_ROUTE.cumulative, progress: simProgress };
    return {
      now,
      hour,
      meal,
      position,
      places,
      rank: (filter, limit) => ranked({ places, position, meal, profile, filter, limit, route }),
      mealTop3: () => mealOptions({ places, position, meal, profile, now, route }),
    };
  }, [now, hour, meal, position, places, profile, simProgress]);
}
