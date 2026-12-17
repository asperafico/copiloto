import { assertEquals } from 'jsr:@std/assert@1';

import {
  cuisineKeys,
  googleCategory,
  googleToPlace,
  opensLate,
  osmToPlace,
  type PlaceRow,
  placeToRow,
  preferGoogle,
  rowToPlace,
  tileOf,
} from './mapping.ts';
import { photoTarget } from './photos.ts';

const sorted = (a: string[]) => [...a].sort();

Deno.test('cuisineKeys maps provider text to canonical keys', () => {
  assertEquals(cuisineKeys('korean_restaurant barbecue_restaurant'), ['churrasco', 'coreana']);
  assertEquals(cuisineKeys('italian;pizza'), ['italiana']);
  assertEquals(cuisineKeys(''), []);
});

Deno.test('googleCategory prefers the primary type', () => {
  assertEquals(googleCategory(['bar', 'restaurant'], 'restaurant'), 'food');
  assertEquals(googleCategory(['coffee_shop', 'store']), 'cafe');
  assertEquals(googleCategory(['art_gallery']), 'museum');
  assertEquals(googleCategory(['lodging']), 'hotel');
  assertEquals(googleCategory(['gas_station']), null);
});

Deno.test('googleToPlace maps a restaurant with hours, price and meals', () => {
  const place = googleToPlace({
    id: 'abc',
    displayName: { text: 'Sun Nong Dan' },
    location: { latitude: 34.0637, longitude: -118.2996 },
    types: ['korean_restaurant', 'restaurant'],
    primaryType: 'korean_restaurant',
    primaryTypeDisplayName: { text: 'Restaurante coreano' },
    priceLevel: 'PRICE_LEVEL_MODERATE',
    rating: 4.5,
    servesLunch: true,
    servesDinner: true,
    servesVegetarianFood: false,
    regularOpeningHours: {
      periods: [{ open: { day: 1, hour: 11, minute: 0 }, close: { day: 2, hour: 2, minute: 0 } }],
    },
    photos: [{ name: 'places/abc/photos/p1' }],
  });
  assertEquals(place?.id, 'g:abc');
  assertEquals(place?.cat, 'food');
  assertEquals(place?.price, 2);
  assertEquals(sorted(place?.meals ?? []), ['dinner', 'late', 'lunch']);
  assertEquals(place?.cuisines, ['coreana']);
  assertEquals(place?.photoRef, 'places/abc/photos/p1');
  assertEquals(place?.iconic, false);
});

Deno.test('googleToPlace gives cafes breakfast and snack, and flags popular attractions', () => {
  const cafe = googleToPlace({
    id: 'c',
    displayName: { text: 'Café' },
    location: { latitude: 1, longitude: 2 },
    types: ['coffee_shop'],
  });
  assertEquals(sorted(cafe?.meals ?? []), ['breakfast', 'snack']);

  const museum = googleToPlace({
    id: 'm',
    displayName: { text: 'LACMA' },
    location: { latitude: 1, longitude: 2 },
    types: ['museum', 'tourist_attraction'],
    rating: 4.6,
    userRatingCount: 25000,
  });
  assertEquals(museum?.cat, 'museum');
  assertEquals(museum?.iconic, true);
  assertEquals(museum?.meals, []);
});

Deno.test('googleToPlace defaults restaurants without serves* data to lunch and dinner', () => {
  const p = googleToPlace({
    id: 'r',
    displayName: { text: 'R' },
    location: { latitude: 1, longitude: 2 },
    types: ['restaurant'],
  });
  assertEquals(sorted(p?.meals ?? []), ['dinner', 'lunch']);
});

Deno.test('googleToPlace rejects incomplete or irrelevant places', () => {
  assertEquals(googleToPlace({ id: 'x', displayName: { text: 'X' } }), null);
  assertEquals(
    googleToPlace({
      id: 'x',
      displayName: { text: 'X' },
      location: { latitude: 1, longitude: 2 },
      types: ['gas_station'],
    }),
    null,
  );
});

Deno.test('opensLate detects periods crossing midnight and 24h places', () => {
  assertEquals(opensLate({ always: true }), true);
  assertEquals(
    opensLate({
      periods: [{ open: { day: 1, hour: 11, minute: 0 }, close: { day: 1, hour: 22, minute: 0 } }],
    }),
    false,
  );
  assertEquals(
    opensLate({
      periods: [{ open: { day: 1, hour: 11, minute: 0 }, close: { day: 2, hour: 0, minute: 0 } }],
    }),
    false,
  );
});

Deno.test('osmToPlace follows the prototype rules', () => {
  const cafe = osmToPlace({
    type: 'node',
    id: 1,
    lat: 1,
    lon: 2,
    tags: { name: 'Padoca', shop: 'bakery' },
  });
  assertEquals(cafe?.id, 'osmn1');
  assertEquals(cafe?.cat, 'cafe');
  assertEquals(sorted(cafe?.meals ?? []), ['breakfast', 'snack']);

  const fastFood = osmToPlace({
    type: 'way',
    id: 2,
    center: { lat: 1, lon: 2 },
    tags: { name: 'Burger', amenity: 'fast_food', cuisine: 'burger', opening_hours: '24/7' },
  });
  assertEquals(sorted(fastFood?.meals ?? []), ['breakfast', 'dinner', 'late', 'lunch', 'snack']);
  assertEquals(fastFood?.hours, { always: true });
  assertEquals(fastFood?.cuisines, ['street_food']);

  const bar = osmToPlace({
    type: 'node',
    id: 3,
    lat: 1,
    lon: 2,
    tags: { name: 'Bar', amenity: 'pub' },
  });
  assertEquals(sorted(bar?.meals ?? []), ['dinner', 'late']);

  const museum = osmToPlace({
    type: 'node',
    id: 4,
    lat: 1,
    lon: 2,
    tags: { name: 'Museu', tourism: 'museum', wikipedia: 'pt:Museu' },
  });
  assertEquals(museum?.iconic, true);
  assertEquals(museum?.meals, []);

  const veg = osmToPlace({
    type: 'node',
    id: 5,
    lat: 1,
    lon: 2,
    tags: { name: 'Veg', amenity: 'restaurant', 'diet:vegan': 'only', wikipedia: 'pt:Veg' },
  });
  assertEquals(veg?.diet, ['vegano']);
  assertEquals(veg?.iconic, false);

  assertEquals(
    osmToPlace({ type: 'node', id: 6, lat: 1, lon: 2, tags: { amenity: 'restaurant' } }),
    null,
  );
});

Deno.test('tileOf groups nearby points into the same tile', () => {
  assertEquals(tileOf(34.0622, -118.3613).key, tileOf(34.0699, -118.3701).key);
  assertEquals(tileOf(34.0622, -118.3613).key === tileOf(34.0822, -118.3613).key, false);
});

Deno.test('placeToRow and rowToPlace round-trip', () => {
  const place = osmToPlace({
    type: 'node',
    id: 1,
    lat: 10.5,
    lon: -20.25,
    tags: { name: 'P', amenity: 'cafe' },
  })!;
  const row = placeToRow(place);
  assertEquals(row.geom, 'SRID=4326;POINT(-20.25 10.5)');
  const back = rowToPlace({ ...row, lat: place.lat, lon: place.lon } as unknown as PlaceRow);
  assertEquals(back, {
    ...place,
    price: undefined,
    rating: undefined,
    photoRef: undefined,
    wiki: undefined,
  });
});

Deno.test('preferGoogle drops OSM rows only when Google rows exist', () => {
  const osm = osmToPlace({
    type: 'node',
    id: 1,
    lat: 1,
    lon: 2,
    tags: { name: 'P', amenity: 'cafe' },
  })!;
  const google = { ...osm, id: 'g:1', source: 'google' as const };
  assertEquals(preferGoogle([osm]).length, 1);
  assertEquals(
    preferGoogle([osm, google]).map((p) => p.id),
    ['g:1'],
  );
});

Deno.test('photoTarget validates references and never includes a key', () => {
  const g = photoTarget(new URLSearchParams('ref=places/abc/photos/p1&w=400'));
  assertEquals(
    g?.url,
    'https://places.googleapis.com/v1/places/abc/photos/p1/media?maxWidthPx=400&skipHttpRedirect=true',
  );
  assertEquals(photoTarget(new URLSearchParams('ref=../secrets')), null);
  assertEquals(photoTarget(new URLSearchParams('ref=places/abc/photos/p1?key=x')), null);
  const w = photoTarget(new URLSearchParams('wiki=en:Wiltern Theatre'));
  assertEquals(w?.url, 'https://en.wikipedia.org/api/rest_v1/page/summary/Wiltern_Theatre');
  assertEquals(photoTarget(new URLSearchParams('wiki=evil.com/x:Y')), null);
  assertEquals(photoTarget(new URLSearchParams('')), null);
});
