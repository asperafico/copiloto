import { makePlace } from './testing';
import { fetchRadius, mergePlaces, shouldFetch } from './store';

describe('mergePlaces', () => {
  const here = [34.0622, -118.3613] as const;

  it('replaces by id, adds new ones and drops places further than 4 km', () => {
    const current = [
      makePlace({ id: 'a', cat: 'food', name: 'old' }),
      makePlace({ id: 'far', cat: 'food', lat: 34.2 }),
    ];
    const fresh = [
      makePlace({ id: 'a', cat: 'food', name: 'new' }),
      makePlace({ id: 'b', cat: 'cafe' }),
    ];
    const merged = mergePlaces(current, fresh, here);
    expect(merged.map((p) => p.id)).toEqual(['a', 'b']);
    expect(merged[0]?.name).toBe('new');
  });
});

describe('shouldFetch', () => {
  const base = { position: [34.0622, -118.3613] as const, radius: 1500, now: 100_000 };

  it('fetches on the first fix', () => {
    expect(shouldFetch({ ...base, lastCenter: null, lastAt: 0 })).toBe(true);
  });

  it('waits until the user moved 45% of the radius', () => {
    expect(shouldFetch({ ...base, lastCenter: [34.0622, -118.3613], lastAt: 0 })).toBe(false);
    expect(shouldFetch({ ...base, lastCenter: [34.07, -118.3613], lastAt: 0 })).toBe(true);
  });

  it('never fetches twice within 15 seconds', () => {
    expect(shouldFetch({ ...base, lastCenter: [34.07, -118.3613], lastAt: 90_000 })).toBe(false);
  });
});

describe('fetchRadius', () => {
  it('widens when moving fast', () => {
    expect(fetchRadius(0)).toBe(1500);
    expect(fetchRadius(15)).toBe(2500);
  });
});
