import { makePlace } from '@/features/places/testing';

import { effectiveDistance, mealOptions, ranked, score, type ScoreProfile } from './score';

const neutral: ScoreProfile = {
  ageBand: 'adulto',
  travelWith: 'casal',
  interests: [],
  budget: 4,
  diet: 'nenhuma',
};
const ctx = (profile: Partial<ScoreProfile> = {}, extra = {}) => ({
  meal: 'lunch' as const,
  profile: { ...neutral, ...profile },
  ...extra,
});

describe('score', () => {
  it('adds 2 per matching interest and 1 per matching tag', () => {
    const museum = makePlace({ id: 'm', cat: 'museum', tags: ['cinema'] });
    expect(score(museum, ctx())).toBe(0);
    expect(score(museum, ctx({ interests: ['arte', 'historia'] }))).toBe(4);
    expect(score(museum, ctx({ interests: ['cinema'] }))).toBe(1);
  });

  it('adds 2 for iconic places', () => {
    expect(score(makePlace({ id: 'i', cat: 'attraction', iconic: true }), ctx())).toBe(2);
  });

  it('applies family rules, also for travellers with small children', () => {
    const park = makePlace({ id: 'p', cat: 'park', kids: true });
    const bar = makePlace({ id: 'b', cat: 'bar', meals: ['lunch'] });
    expect(score(park, ctx({ travelWith: 'familia' }))).toBe(2);
    expect(score(park, ctx({ ageBand: 'crianca' }))).toBe(2);
    expect(score(bar, ctx({ travelWith: 'familia' }))).toBe(3 - 4);
  });

  it('applies senior and young rules', () => {
    const museum = makePlace({ id: 'm', cat: 'museum' });
    const viewpoint = makePlace({ id: 'v', cat: 'viewpoint' });
    const bar = makePlace({ id: 'b', cat: 'bar', meals: ['lunch'] });
    expect(score(museum, ctx({ ageBand: 'senior' }))).toBe(1);
    expect(score(bar, ctx({ ageBand: 'senior' }))).toBe(3 - 2);
    expect(score(viewpoint, ctx({ ageBand: 'jovem' }))).toBe(1);
    expect(score(bar, ctx({ ageBand: 'jovem' }))).toBe(3 + 1);
  });

  it('penalises 2 per price level above the budget', () => {
    const pricey = makePlace({ id: 'x', cat: 'shopping', price: 4 });
    expect(score(pricey, ctx({ budget: 2 }))).toBe(-4);
    expect(score(pricey, ctx({ budget: 4 }))).toBe(0);
  });

  it('rewards a met dietary restriction and mildly penalises unknown', () => {
    const vegan = makePlace({ id: 'v', cat: 'food', meals: ['lunch'], diet: ['vegano'] });
    const plain = makePlace({ id: 'p', cat: 'food', meals: ['lunch'] });
    expect(score(vegan, ctx({ diet: 'vegano' }))).toBe(3 + 3);
    expect(score(plain, ctx({ diet: 'vegano' }))).toBe(3 - 0.5);
  });

  it('gives +3 to food serving the current meal and -3 otherwise', () => {
    const dinnerOnly = makePlace({ id: 'd', cat: 'food', meals: ['dinner'] });
    expect(score(dinnerOnly, ctx())).toBe(-3);
    expect(score(dinnerOnly, { ...ctx(), meal: 'dinner' })).toBe(3);
  });

  it('subtracts distance / 700 and adds the learned boost', () => {
    const museum = makePlace({ id: 'm', cat: 'museum' });
    expect(score(museum, ctx({}, { distance: 1400 }))).toBe(-2);
    expect(score(museum, ctx({}, { learnedBoost: () => 1.5 }))).toBe(1.5);
  });
});

describe('effectiveDistance', () => {
  // Straight road heading north; one point every ~1.1 km.
  const points = [
    [34.0, -118.3],
    [34.01, -118.3],
    [34.02, -118.3],
  ] as const;
  const cumulative = [0, 1112, 2224];

  it('is the straight-line distance without a route', () => {
    expect(effectiveDistance({ lat: 34.02, lon: -118.3 }, 500)).toBe(500);
  });

  it('adds a quarter of the remaining route distance for places ahead', () => {
    const d = effectiveDistance({ lat: 34.02, lon: -118.3 }, 2224, {
      points,
      cumulative,
      progress: 0,
    });
    expect(d).toBeCloseTo(2224 * 0.25, 0);
  });

  it('ignores route points already passed and caps at 1.5x straight line', () => {
    const behind = { lat: 34.0, lon: -118.3 };
    const d = effectiveDistance(behind, 1112, { points, cumulative, progress: 1112 });
    expect(d).toBeCloseTo(1112, 0);
    expect(effectiveDistance(behind, 100, { points, cumulative, progress: 2224 })).toBe(150);
  });
});

describe('ranked and mealOptions', () => {
  const here = [34.0622, -118.3613] as const;
  const noon = new Date(2026, 11, 14, 12, 0);
  const closedAtNoon = {
    periods: [{ open: { day: 1, hour: 18, minute: 0 }, close: { day: 1, hour: 23, minute: 0 } }],
  };
  const places = [
    makePlace({ id: 'far-lunch', cat: 'food', meals: ['lunch'], lat: 34.09 }),
    makePlace({ id: 'near-lunch', cat: 'food', meals: ['lunch'] }),
    makePlace({ id: 'dinner-only', cat: 'food', meals: ['dinner'] }),
    makePlace({ id: 'closed', cat: 'food', meals: ['lunch'], hours: closedAtNoon }),
    makePlace({ id: 'museum', cat: 'museum' }),
  ];

  it('orders by score and honours filter and limit', () => {
    const list = ranked({ places, position: here, meal: 'lunch', profile: neutral, limit: 2 });
    expect(list.map((r) => r.place.id)).toEqual(['near-lunch', 'closed']);
    const museums = ranked({
      places,
      position: here,
      meal: 'lunch',
      profile: neutral,
      filter: (p) => p.cat === 'museum',
    });
    expect(museums).toHaveLength(1);
  });

  it('changes the suggestions between lunch and dinner', () => {
    const lunch = mealOptions({
      places,
      position: here,
      meal: 'lunch',
      profile: neutral,
      now: noon,
    });
    expect(lunch.map((r) => r.place.id)).toEqual(['near-lunch', 'far-lunch']);
    const dinner = mealOptions({
      places,
      position: here,
      meal: 'dinner',
      profile: neutral,
      now: new Date(2026, 11, 14, 19, 0),
    });
    expect(dinner.map((r) => r.place.id)).toEqual(['dinner-only']);
  });
});
