import { env } from '@/lib/env';
import { ensureSession, supabase } from '@/lib/supabase';

import type { Place } from './types';

export class PlacesUnavailableError extends Error {}

interface PlacesResponse {
  source: 'google' | 'osm' | null;
  places: Place[];
}

/** Calls the `places` Edge Function. Provider keys stay on the server. */
export async function fetchPlaces(lat: number, lon: number, radius: number): Promise<Place[]> {
  if (!supabase) throw new PlacesUnavailableError('Supabase não configurado');
  await ensureSession();
  const { data, error } = await supabase.functions.invoke<PlacesResponse>('places', {
    body: { lat, lon, radius },
  });
  if (error) throw error;
  return data?.places ?? [];
}

export interface PhotoSource {
  uri: string;
  headers: Record<string, string>;
}

/** Image source served by the `photos` Edge Function, or null when the place has no photo. */
export function photoSource(
  place: Pick<Place, 'photoRef' | 'wiki'>,
  accessToken: string | null,
  width = 640,
): PhotoSource | null {
  if (!env.supabaseUrl || !accessToken) return null;
  const query = place.photoRef
    ? `ref=${encodeURIComponent(place.photoRef)}`
    : place.wiki
      ? `wiki=${encodeURIComponent(place.wiki)}`
      : null;
  if (!query) return null;
  return {
    uri: `${env.supabaseUrl}/functions/v1/photos?${query}&w=${width}`,
    headers: { Authorization: `Bearer ${accessToken}`, apikey: env.supabaseAnonKey },
  };
}
