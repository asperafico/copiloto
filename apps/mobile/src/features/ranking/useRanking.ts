import { useMemo } from 'react';

import { useLocationStore } from '@/features/map/locationStore';
import { hourOf, mealKey, type MealKey } from '@/features/meals/meals';
import { useClock } from '@/features/meals/useClock';
import { usePlacesStore } from '@/features/places/store';
import type { Place } from '@/features/places/types';
import { useProfile } from '@/features/profile/store';
import type { LatLon } from '@/lib/geo';

import { mealOptions, ranked, type Ranked } from './score';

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
  const hour = hourOf(now);
  const meal = mealKey(hour);

  return useMemo(
    () => ({
      now,
      hour,
      meal,
      position,
      places,
      rank: (filter, limit) => ranked({ places, position, meal, profile, filter, limit }),
      mealTop3: () => mealOptions({ places, position, meal, profile, now }),
    }),
    [now, hour, meal, position, places, profile],
  );
}
