/** Personalised place score (SPEC §5), ported from the prototype. */

import { isSuggestable, servesMeal, type MealKey } from '@/features/meals/meals';
import type { Category, Place } from '@/features/places/types';
import type { Profile } from '@/features/profile/types';
import { dist, type LatLon } from '@/lib/geo';

export const INTEREST_MAP: Record<Category, readonly string[]> = {
  museum: ['arte', 'historia', 'cultura'],
  attraction: ['cultura', 'arquitetura', 'fotografia'],
  historic: ['historia', 'cultura'],
  viewpoint: ['natureza', 'fotografia'],
  park: ['natureza', 'esportes'],
  food: ['gastronomia'],
  cafe: ['gastronomia'],
  bar: ['vida_noturna'],
  shopping: ['compras'],
  hotel: [],
};

export type ScoreProfile = Pick<
  Profile,
  'ageBand' | 'travelWith' | 'interests' | 'budget' | 'diet'
>;

export interface ScoreContext {
  meal: MealKey;
  profile: ScoreProfile;
  /** Effective distance in metres (see `effectiveDistance`). */
  distance?: number;
  /** Learned boost (SPEC §6.3). Returns 0 until the learning engine lands in Phase 4. */
  learnedBoost?: (place: Place) => number;
}

/** Travelling as a family or with small children counts as "family" for scoring. */
export const isFamilyTrip = (profile: Pick<Profile, 'ageBand' | 'travelWith'>): boolean =>
  profile.travelWith === 'familia' || profile.ageBand === 'crianca';

export function score(place: Place, ctx: ScoreContext): number {
  const { profile } = ctx;
  let s = 0;
  for (const interest of INTEREST_MAP[place.cat]) {
    if (profile.interests.includes(interest)) s += 2;
  }
  for (const tag of place.tags) {
    if (profile.interests.includes(tag)) s += 1;
  }
  if (place.iconic) s += 2;
  if (isFamilyTrip(profile)) {
    if (place.kids) s += 2;
    if (place.cat === 'bar') s -= 4;
  }
  if (profile.ageBand === 'senior') {
    if (place.cat === 'museum' || place.cat === 'viewpoint') s += 1;
    if (place.cat === 'bar') s -= 2;
  }
  if (profile.ageBand === 'jovem') {
    if (place.cat === 'bar' || place.cat === 'viewpoint') s += 1;
  }
  if (place.price && place.price > profile.budget) s -= 2 * (place.price - profile.budget);
  if (profile.diet !== 'nenhuma' && (place.cat === 'food' || place.cat === 'cafe')) {
    s += place.diet.includes(profile.diet) ? 3 : -0.5;
  }
  if (place.cat === 'food' || place.cat === 'cafe' || place.cat === 'bar') {
    s += servesMeal(place, ctx.meal) ? 3 : -3;
  }
  s += ctx.learnedBoost?.(place) ?? 0;
  s -= (ctx.distance ?? 0) / 700;
  return s;
}

/** A route with cumulative distances, used to favour places still ahead. */
export interface RouteProgress {
  points: readonly LatLon[];
  /** Cumulative metres from the start for each point. */
  cumulative: readonly number[];
  /** Metres already travelled along the route. */
  progress: number;
}

/**
 * SPEC §5: with a route, distance to the nearest route point still ahead plus
 * 0.25 × how far along the route that point is; otherwise straight-line distance.
 * Capped at 1.5 × the straight-line distance, as in the prototype.
 */
export function effectiveDistance(
  place: Pick<Place, 'lat' | 'lon'>,
  straightLine: number,
  route?: RouteProgress | null,
): number {
  if (!route) return straightLine;
  const target: LatLon = [place.lat, place.lon];
  let best = Infinity;
  route.points.forEach((point, i) => {
    const along = route.cumulative[i] ?? 0;
    if (along < route.progress - 200) return;
    const d = dist(point, target) + Math.max(0, along - route.progress) * 0.25;
    if (d < best) best = d;
  });
  return Math.min(best, straightLine * 1.5);
}

export interface Ranked {
  place: Place;
  /** Straight-line distance from the user, in metres (0 without a position). */
  distance: number;
  score: number;
}

export interface RankInput {
  places: readonly Place[];
  position: LatLon | null;
  meal: MealKey;
  profile: ScoreProfile;
  filter?: (place: Place) => boolean;
  limit?: number;
  route?: RouteProgress | null;
  learnedBoost?: (place: Place) => number;
}

export function ranked(input: RankInput): Ranked[] {
  const { places, position, meal, profile, filter, limit, route, learnedBoost } = input;
  const out: Ranked[] = [];
  for (const place of places) {
    if (filter && !filter(place)) continue;
    const distance = position ? dist(position, [place.lat, place.lon]) : 0;
    out.push({
      place,
      distance,
      score: score(place, {
        meal,
        profile,
        learnedBoost,
        distance: effectiveDistance(place, distance, route),
      }),
    });
  }
  out.sort((a, b) => b.score - a.score);
  return limit === undefined ? out : out.slice(0, limit);
}

/** Top options for the meal card: food places serving the meal and not known to be closed. */
export function mealOptions(input: Omit<RankInput, 'filter' | 'limit'> & { now: Date }): Ranked[] {
  return ranked({
    ...input,
    limit: 3,
    filter: (place) =>
      (place.cat === 'food' || place.cat === 'cafe' || place.cat === 'bar') &&
      servesMeal(place, input.meal) &&
      isSuggestable(place, input.now),
  });
}
