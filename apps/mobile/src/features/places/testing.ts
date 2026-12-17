import type { Place } from './types';

/** Builds a Place for tests with sensible defaults. */
export function makePlace(overrides: Partial<Place> & Pick<Place, 'id' | 'cat'>): Place {
  return {
    source: 'demo',
    name: overrides.id,
    lat: 34.0622,
    lon: -118.3613,
    meals: [],
    cuisines: [],
    tags: [],
    diet: [],
    kids: false,
    iconic: false,
    ...overrides,
  };
}
