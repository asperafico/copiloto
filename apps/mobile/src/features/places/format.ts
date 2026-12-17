import { fmtDist } from '@/lib/geo';

import { CATS, type Place } from './types';

/** "Restaurante coreano · $$ · 480 m" */
export function placeSubtitle(place: Place, distance: number | null): string {
  const parts = [place.cuisineLabel ?? CATS[place.cat].label];
  if (place.price) parts.push('$'.repeat(place.price));
  if (distance !== null) parts.push(fmtDist(distance));
  return parts.join(' · ');
}
