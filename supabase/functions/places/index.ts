// Edge Function `places`: nearby places for the app.
// Google Places API (New) with OpenStreetMap/Overpass as a free fallback,
// cached in the `places` table per map tile. The Google key never leaves here.

import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

import { corsHeaders, errorResponse, json } from '../_shared/http.ts';
import {
  GOOGLE_FIELD_MASK,
  GOOGLE_TYPE_GROUPS,
  type GooglePlace,
  googleToPlace,
  type OsmElement,
  osmToPlace,
  overpassQuery,
  type PlaceDTO,
  type PlaceRow,
  placeToRow,
  preferGoogle,
  rowToPlace,
  tileOf,
} from '../_shared/mapping.ts';

const TILE_RADIUS_M = 2000;
const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const cacheHours = (): number => Number(Deno.env.get('PLACES_CACHE_HOURS') ?? '24') || 24;

async function fetchGoogle(lat: number, lon: number, key: string): Promise<PlaceDTO[]> {
  const requests = GOOGLE_TYPE_GROUPS.map(async (includedTypes) => {
    const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': GOOGLE_FIELD_MASK,
      },
      body: JSON.stringify({
        includedTypes,
        maxResultCount: 20,
        rankPreference: 'POPULARITY',
        languageCode: 'pt-BR',
        locationRestriction: {
          circle: { center: { latitude: lat, longitude: lon }, radius: TILE_RADIUS_M },
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Google Places ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const body = (await res.json()) as { places?: GooglePlace[] };
    return body.places ?? [];
  });
  const settled = await Promise.allSettled(requests);
  const ok = settled.filter((s) => s.status === 'fulfilled');
  if (ok.length === 0) {
    const first = settled[0] as PromiseRejectedResult;
    throw first.reason;
  }
  settled.forEach((s) => {
    if (s.status === 'rejected') console.warn('Google Places group failed:', s.reason);
  });
  const byId = new Map<string, PlaceDTO>();
  for (const s of ok) {
    for (const g of (s as PromiseFulfilledResult<GooglePlace[]>).value) {
      const place = googleToPlace(g);
      if (place) byId.set(place.id, place);
    }
  }
  return [...byId.values()];
}

async function fetchOverpass(lat: number, lon: number): Promise<PlaceDTO[]> {
  const query = overpassQuery(lat, lon, TILE_RADIUS_M);
  let lastError: unknown = new Error('Overpass unavailable');
  for (const url of OVERPASS_URLS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        body: 'data=' + encodeURIComponent(query),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      if (!res.ok) {
        lastError = new Error(`Overpass ${res.status}`);
        continue;
      }
      const body = (await res.json()) as { elements?: OsmElement[] };
      return (body.elements ?? []).map(osmToPlace).filter((p): p is PlaceDTO => p !== null);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

/** Fetches a tile from a provider and stores it, unless the cache is still fresh. */
async function ensureTile(db: SupabaseClient, lat: number, lon: number): Promise<string | null> {
  const tile = tileOf(lat, lon);
  const { data: fetched } = await db
    .from('place_fetches')
    .select('source, fetched_at')
    .eq('tile', tile.key)
    .maybeSingle();
  const freshSince = Date.now() - cacheHours() * 3600_000;
  if (fetched && new Date(fetched.fetched_at).getTime() > freshSince) return fetched.source;

  const key = Deno.env.get('GOOGLE_PLACES_API_KEY');
  let places: PlaceDTO[] | null = null;
  let source: 'google' | 'osm' = 'google';
  if (key) {
    try {
      places = await fetchGoogle(tile.lat, tile.lon, key);
    } catch (error) {
      console.error('Google Places failed, falling back to Overpass:', error);
    }
  }
  if (!places) {
    source = 'osm';
    try {
      places = await fetchOverpass(tile.lat, tile.lon);
    } catch (error) {
      console.error('Overpass failed:', error);
      return fetched?.source ?? null; // serve whatever is cached, even if stale
    }
  }
  if (places.length > 0) {
    const { error } = await db.from('places').upsert(places.map(placeToRow));
    if (error) throw new Error(`places upsert: ${error.message}`);
  }
  await db.from('place_fetches').upsert({
    tile: tile.key,
    source,
    fetched_at: new Date().toISOString(),
  });
  return source;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  let body: { lat?: unknown; lon?: unknown; radius?: unknown };
  try {
    body = await req.json();
  } catch {
    return errorResponse('Invalid JSON body', 400);
  }
  const lat = Number(body.lat);
  const lon = Number(body.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return errorResponse('lat and lon are required', 400);
  }
  const radius = Math.min(3000, Math.max(300, Number(body.radius) || 1500));

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return errorResponse('Server not configured', 500);
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  try {
    const source = await ensureTile(db, lat, lon);
    const { data, error } = await db.rpc('places_nearby', {
      p_lat: lat,
      p_lon: lon,
      p_radius: radius,
      p_limit: 400,
    });
    if (error) throw new Error(`places_nearby: ${error.message}`);
    const places = preferGoogle(((data ?? []) as PlaceRow[]).map(rowToPlace));
    return json({ source, places });
  } catch (error) {
    console.error(error);
    return errorResponse('Não foi possível carregar os lugares agora.', 502);
  }
});
