// Pure mapping from provider payloads (Google Places API New, OSM/Overpass)
// to the app's place model. No network or Deno APIs here so it is unit-testable.

export type Category =
  | 'food'
  | 'cafe'
  | 'bar'
  | 'museum'
  | 'attraction'
  | 'historic'
  | 'viewpoint'
  | 'park'
  | 'hotel'
  | 'shopping';

export type MealKey = 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'late';

export interface WeekPoint {
  day: number;
  hour: number;
  minute: number;
}

export interface OpeningHours {
  always?: boolean;
  periods?: { open: WeekPoint; close?: WeekPoint }[];
  raw?: string;
}

/** Shape sent to the app (matches `Place` in apps/mobile). */
export interface PlaceDTO {
  id: string;
  source: 'google' | 'osm';
  name: string;
  cat: Category;
  lat: number;
  lon: number;
  meals: MealKey[];
  cuisines: string[];
  cuisineLabel?: string;
  price?: number;
  rating?: number;
  hours?: OpeningHours;
  photoRef?: string;
  wiki?: string;
  tags: string[];
  diet: string[];
  kids: boolean;
  iconic: boolean;
  desc?: string;
}

const CAT_LABEL: Record<Category, string> = {
  food: 'Restaurante',
  cafe: 'Café / Padaria',
  bar: 'Bar',
  museum: 'Museu',
  attraction: 'Atração',
  historic: 'Histórico',
  viewpoint: 'Mirante',
  park: 'Parque',
  hotel: 'Hotel',
  shopping: 'Compras',
};

const FOOD_CATS: readonly Category[] = ['food', 'cafe', 'bar'];
const isFoodCat = (cat: Category): boolean => FOOD_CATS.includes(cat);

/** Canonical cuisine keys (SPEC §6.2) with the prototype's matching patterns. */
export const CUISINES: readonly (readonly [string, RegExp])[] = [
  ['italiana', /ital|pizz|pasta|massa/],
  ['japonesa', /jap|sushi|ramen|izakaya/],
  ['mexicana', /mexic|taco|burrito/],
  ['brasileira', /brazil|brasil/],
  ['frutos_do_mar', /sea ?food|fish|peixe|frutos do mar|oyster|ostra/],
  ['churrasco', /steak|bbq|barbecue|churras|grill|carne/],
  ['coreana', /korea|corean/],
  ['chinesa', /chinese|chines|dim ?sum|cantonese|szechuan/],
  ['francesa', /french|frances|bistr/],
  ['mediterranea', /leban|arab|árabe|mediterr|greek|grega|turk|turca|kebab|falafel|middle_eastern/],
  ['indiana', /indian|indiana/],
  ['tailandesa', /thai|tailand|vietn|pho/],
  ['vegetariana', /vegetar|vegan/],
  ['street_food', /burger|hamb|hot ?dog|cachorro|sandwich|sandu|deli|fast|american|lanche/],
  ['cafe_padaria', /coffee|café|cafe|bakery|padaria|donut|bagel|breakfast|brunch|p[ãa]o/],
  ['doces', /ice ?cream|sorvet|dessert|doce|pastry|bolo|cake/],
];

export function cuisineKeys(text: string): string[] {
  const s = text.toLowerCase().replace(/_/g, ' ');
  if (!s.trim()) return [];
  return CUISINES.filter(([, rx]) => rx.test(s)).map(([key]) => key);
}

// ------------------------------------------------------------------ Google

export interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  location?: { latitude?: number; longitude?: number };
  types?: string[];
  primaryType?: string;
  primaryTypeDisplayName?: { text?: string };
  priceLevel?: string;
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: {
    periods?: { open?: Partial<WeekPoint>; close?: Partial<WeekPoint> }[];
  };
  servesBreakfast?: boolean;
  servesBrunch?: boolean;
  servesLunch?: boolean;
  servesDinner?: boolean;
  servesVegetarianFood?: boolean;
  goodForChildren?: boolean;
  editorialSummary?: { text?: string };
  photos?: { name?: string }[];
}

/** Type groups requested from Nearby Search (max 20 results per request). */
export const GOOGLE_TYPE_GROUPS: readonly (readonly string[])[] = [
  ['restaurant'],
  ['cafe', 'coffee_shop', 'bakery', 'ice_cream_shop', 'bar', 'fast_food_restaurant'],
  [
    'museum',
    'art_gallery',
    'tourist_attraction',
    'historical_landmark',
    'amusement_park',
    'zoo',
    'aquarium',
    'park',
    'performing_arts_theater',
  ],
  ['hotel', 'lodging'],
  ['shopping_mall', 'department_store'],
];

export const GOOGLE_FIELD_MASK = [
  'id',
  'displayName',
  'location',
  'types',
  'primaryType',
  'primaryTypeDisplayName',
  'priceLevel',
  'rating',
  'userRatingCount',
  'regularOpeningHours.periods',
  'servesBreakfast',
  'servesBrunch',
  'servesLunch',
  'servesDinner',
  'servesVegetarianFood',
  'goodForChildren',
  'editorialSummary',
  'photos.name',
]
  .map((f) => `places.${f}`)
  .join(',');

const has = (types: readonly string[], ...wanted: string[]): boolean =>
  wanted.some((w) => types.includes(w));

export function googleCategory(types: readonly string[], primary?: string): Category | null {
  const all = primary ? [primary, ...types] : [...types];
  const byType = (t: string): Category | null => {
    if (
      ['cafe', 'coffee_shop', 'bakery', 'ice_cream_shop', 'dessert_shop', 'tea_house'].includes(t)
    ) {
      return 'cafe';
    }
    if (['bar', 'pub', 'wine_bar', 'night_club'].includes(t)) return 'bar';
    if (
      t === 'restaurant' ||
      t.endsWith('_restaurant') ||
      t === 'food_court' ||
      t === 'meal_takeaway'
    ) {
      return 'food';
    }
    if (['museum', 'art_gallery'].includes(t)) return 'museum';
    if (['historical_landmark', 'historical_place', 'monument', 'cultural_landmark'].includes(t)) {
      return 'historic';
    }
    if (t === 'observation_deck') return 'viewpoint';
    if (['park', 'national_park', 'garden', 'botanical_garden', 'state_park'].includes(t)) {
      return 'park';
    }
    if (
      [
        'tourist_attraction',
        'amusement_park',
        'zoo',
        'aquarium',
        'performing_arts_theater',
        'stadium',
      ].includes(t)
    ) {
      return 'attraction';
    }
    if (
      [
        'hotel',
        'lodging',
        'hostel',
        'motel',
        'resort_hotel',
        'bed_and_breakfast',
        'guest_house',
        'inn',
      ].includes(t)
    ) {
      return 'hotel';
    }
    if (['shopping_mall', 'department_store', 'market'].includes(t)) return 'shopping';
    return null;
  };
  for (const t of all) {
    const cat = byType(t);
    if (cat) return cat;
  }
  return null;
}

const PRICE_LEVELS: Record<string, number> = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

export function googleHours(g: GooglePlace): OpeningHours | undefined {
  const periods = g.regularOpeningHours?.periods;
  if (!periods || periods.length === 0) return undefined;
  const point = (p?: Partial<WeekPoint>): WeekPoint | undefined =>
    p && typeof p.day === 'number'
      ? { day: p.day, hour: p.hour ?? 0, minute: p.minute ?? 0 }
      : undefined;
  const out: NonNullable<OpeningHours['periods']> = [];
  for (const p of periods) {
    const open = point(p.open);
    if (!open) continue;
    const close = point(p.close);
    if (!close) return { always: true };
    out.push({ open, close });
  }
  return out.length ? { periods: out } : undefined;
}

/** True when some period is still open at 23:30 (crosses midnight) or the place never closes. */
export function opensLate(hours: OpeningHours | undefined): boolean {
  if (!hours) return false;
  if (hours.always) return true;
  return (hours.periods ?? []).some((p) => {
    if (!p.close) return true;
    const crossesMidnight = p.close.day !== p.open.day;
    return crossesMidnight && (p.close.hour > 0 || p.close.minute > 0);
  });
}

export function googleMeals(g: GooglePlace, cat: Category, hours?: OpeningHours): MealKey[] {
  if (!isFoodCat(cat)) return [];
  const types = g.types ?? [];
  const meals = new Set<MealKey>();
  if (g.servesBreakfast || g.servesBrunch) meals.add('breakfast');
  if (g.servesLunch) meals.add('lunch');
  if (g.servesDinner) meals.add('dinner');
  if (cat === 'cafe') {
    meals.add('breakfast');
    meals.add('snack');
  }
  if (cat === 'bar') {
    meals.add('dinner');
    meals.add('late');
  }
  if (has(types, 'fast_food_restaurant', 'hamburger_restaurant', 'sandwich_shop')) {
    (['lunch', 'dinner', 'snack', 'late'] as const).forEach((m) => meals.add(m));
  }
  if (has(types, 'breakfast_restaurant', 'brunch_restaurant')) meals.add('breakfast');
  const servesKnown = [g.servesBreakfast, g.servesBrunch, g.servesLunch, g.servesDinner].some(
    (v) => v !== undefined,
  );
  if (cat === 'food' && !servesKnown && meals.size === 0) {
    meals.add('lunch');
    meals.add('dinner');
  }
  if (opensLate(hours)) meals.add('late');
  if (hours?.always) meals.add('breakfast');
  return [...meals];
}

export function googleToPlace(g: GooglePlace): PlaceDTO | null {
  const lat = g.location?.latitude;
  const lon = g.location?.longitude;
  const name = g.displayName?.text;
  if (!g.id || !name || typeof lat !== 'number' || typeof lon !== 'number') return null;
  const types = g.types ?? [];
  const cat = googleCategory(types, g.primaryType);
  if (!cat) return null;
  const food = isFoodCat(cat);
  const hours = googleHours(g);
  const typeLabel = g.primaryTypeDisplayName?.text;
  const cuisines = food
    ? cuisineKeys(`${types.join(' ')} ${typeLabel ?? ''}${cat === 'cafe' ? ' cafe' : ''}`)
    : [];
  const popular = (g.userRatingCount ?? 0) >= 3000 && (g.rating ?? 0) >= 4.3;
  return {
    id: `g:${g.id}`,
    source: 'google',
    name,
    cat,
    lat,
    lon,
    meals: googleMeals(g, cat, hours),
    cuisines,
    cuisineLabel: typeLabel,
    price: g.priceLevel ? PRICE_LEVELS[g.priceLevel] : undefined,
    rating: g.rating,
    hours,
    photoRef: g.photos?.[0]?.name,
    tags: [],
    diet: g.servesVegetarianFood ? ['vegetariano'] : [],
    kids: g.goodForChildren === true || has(types, 'zoo', 'aquarium', 'amusement_park', 'park'),
    // Google has no Wikipedia link, so "iconic" = a very well-reviewed non-food place.
    iconic: !food && cat !== 'hotel' && popular,
    desc: g.editorialSummary?.text ?? `${typeLabel ?? CAT_LABEL[cat]}.`,
  };
}

// --------------------------------------------------------------------- OSM

export interface OsmElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export function overpassQuery(lat: number, lon: number, radius: number): string {
  const a = `(around:${Math.round(radius)},${lat.toFixed(5)},${lon.toFixed(5)})`;
  return (
    `[out:json][timeout:25];(` +
    `nwr["tourism"~"^(museum|attraction|gallery|viewpoint|zoo|theme_park|aquarium)$"]["name"]${a};` +
    `nwr["amenity"~"^(restaurant|cafe|fast_food|bar|pub|ice_cream|food_court)$"]["name"]${a};` +
    `nwr["tourism"~"^(hotel|hostel|guest_house|motel)$"]["name"]${a};` +
    `nwr["shop"~"^(mall|department_store|bakery)$"]["name"]${a};` +
    `nwr["historic"~"^(monument|castle|memorial|ruins|building|church|fort)$"]["name"]${a};` +
    `nwr["leisure"~"^(park|garden|stadium)$"]["name"]${a};` +
    `nwr["amenity"="theatre"]["name"]${a};` +
    `);out center tags 350;`
  );
}

export function osmToPlace(el: OsmElement): PlaceDTO | null {
  const t = el.tags ?? {};
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (lat == null || lon == null || !t.name) return null;
  const am = t.amenity;
  const to = t.tourism;
  let cat: Category | null = null;
  if (am === 'restaurant' || am === 'food_court' || am === 'fast_food') cat = 'food';
  else if (am === 'cafe' || am === 'ice_cream' || t.shop === 'bakery') cat = 'cafe';
  else if (am === 'bar' || am === 'pub') cat = 'bar';
  else if (to === 'museum' || to === 'gallery') cat = 'museum';
  else if (to === 'viewpoint') cat = 'viewpoint';
  else if (to && ['hotel', 'hostel', 'guest_house', 'motel'].includes(to)) cat = 'hotel';
  else if (
    (to && ['attraction', 'zoo', 'theme_park', 'aquarium'].includes(to)) ||
    am === 'theatre' ||
    t.leisure === 'stadium'
  )
    cat = 'attraction';
  else if (t.historic) cat = 'historic';
  else if (t.leisure === 'park' || t.leisure === 'garden') cat = 'park';
  else if (t.shop === 'mall' || t.shop === 'department_store') cat = 'shopping';
  if (!cat) return null;

  const food = isFoodCat(cat);
  const cuisine = (t.cuisine ?? '').replace(/_/g, ' ').replace(/;/g, ', ');
  const meals = new Set<MealKey>();
  if (cat === 'cafe') {
    meals.add('breakfast');
    meals.add('snack');
  }
  if (am === 'restaurant' || am === 'food_court') {
    meals.add('lunch');
    meals.add('dinner');
  }
  if (am === 'fast_food') {
    (['lunch', 'dinner', 'snack', 'late'] as const).forEach((m) => meals.add(m));
  }
  if (cat === 'bar') {
    meals.add('dinner');
    meals.add('late');
  }
  if (/breakfast|brunch|pancake|donut|bagel|coffee/.test(t.cuisine ?? '')) meals.add('breakfast');
  const always = t.opening_hours === '24/7';
  if (always) {
    meals.add('late');
    meals.add('breakfast');
  }
  const diet: string[] = [];
  const yes = (v?: string) => /yes|only/.test(v ?? '');
  if (yes(t['diet:vegetarian'])) diet.push('vegetariano');
  if (yes(t['diet:vegan'])) diet.push('vegano');
  if (yes(t['diet:gluten_free'])) diet.push('sem_gluten');
  if (yes(t['diet:halal'])) diet.push('halal');

  const label = CAT_LABEL[cat];
  const desc =
    t.description ??
    (food
      ? cuisine
        ? `${label} · cozinha ${cuisine}.`
        : `${label}.`
      : `${label}${t.wikipedia ? ' com página na Wikipedia — toque em “Mais”' : ''}.`);

  return {
    id: `osm${el.type[0]}${el.id}`,
    source: 'osm',
    name: t['name:pt'] ?? t.name,
    cat,
    lat,
    lon,
    meals: food ? [...meals] : [],
    cuisines: food ? cuisineKeys(`${t.cuisine ?? ''}${cat === 'cafe' ? ' cafe' : ''}`) : [],
    cuisineLabel: cuisine || undefined,
    hours: always ? { always: true } : t.opening_hours ? { raw: t.opening_hours } : undefined,
    wiki: t.wikipedia,
    tags: [],
    diet,
    kids:
      (to !== undefined && ['zoo', 'aquarium', 'theme_park'].includes(to)) || t.leisure === 'park',
    iconic: Boolean(t.wikipedia || t.wikidata) && !food,
    desc,
  };
}

// ------------------------------------------------------------- Tiles & rows

/** Cache tile (0.02° ≈ 2.2 km) containing a point, with its centre. */
export function tileOf(lat: number, lon: number): { key: string; lat: number; lon: number } {
  const size = 0.02;
  const tLat = Math.floor(lat / size) * size + size / 2;
  const tLon = Math.floor(lon / size) * size + size / 2;
  return { key: `${tLat.toFixed(2)}_${tLon.toFixed(2)}`, lat: tLat, lon: tLon };
}

export interface PlaceRow {
  id: string;
  source: string;
  name: string;
  category: string;
  cuisines: string[];
  price: number | null;
  rating: number | null;
  lat: number;
  lon: number;
  opening_hours: OpeningHours | null;
  meals: string[];
  photo_ref: string | null;
  wiki: string | null;
  tags: string[];
  diet: string[];
  kids: boolean;
  iconic: boolean;
  description: string | null;
  cuisine_label: string | null;
}

export function placeToRow(p: PlaceDTO): Record<string, unknown> {
  return {
    id: p.id,
    source: p.source,
    name: p.name,
    category: p.cat,
    cuisines: p.cuisines,
    price: p.price ?? null,
    rating: p.rating ?? null,
    geom: `SRID=4326;POINT(${p.lon} ${p.lat})`,
    opening_hours: p.hours ?? null,
    meals: p.meals,
    photo_ref: p.photoRef ?? null,
    wiki: p.wiki ?? null,
    tags: p.tags,
    diet: p.diet,
    kids: p.kids,
    iconic: p.iconic,
    description: p.desc ?? null,
    cuisine_label: p.cuisineLabel ?? null,
    updated_at: new Date().toISOString(),
  };
}

export function rowToPlace(r: PlaceRow): PlaceDTO {
  return {
    id: r.id,
    source: r.source as PlaceDTO['source'],
    name: r.name,
    cat: r.category as Category,
    lat: r.lat,
    lon: r.lon,
    meals: r.meals as MealKey[],
    cuisines: r.cuisines,
    cuisineLabel: r.cuisine_label ?? undefined,
    price: r.price ?? undefined,
    rating: r.rating ?? undefined,
    hours: r.opening_hours ?? undefined,
    photoRef: r.photo_ref ?? undefined,
    wiki: r.wiki ?? undefined,
    tags: r.tags,
    diet: r.diet,
    kids: r.kids,
    iconic: r.iconic,
    desc: r.description ?? undefined,
  };
}

/** When both providers cover an area, keep Google's rows to avoid duplicates. */
export function preferGoogle(places: PlaceDTO[]): PlaceDTO[] {
  return places.some((p) => p.source === 'google')
    ? places.filter((p) => p.source === 'google')
    : places;
}
