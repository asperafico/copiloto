import { hourOf, mealKey } from '@/features/meals/meals';
import { pickNarration, type NarrationPick } from '@/features/narration/narration';
import { DEFAULT_PROFILE } from '@/features/profile/types';
import { score } from '@/features/ranking/score';
import type { Side } from '@/lib/geo';

import { DEMO_DESTINATION_ID, DEMO_PLACES, DEMO_ROUTE, DEMO_SPEED } from './demoData';
import { makeRoute, pointAt } from './route';

/** Drives the whole demo route headlessly and returns each narration in order. */
function drive(startHour: number): (NarrationPick & { clockMs: number })[] {
  const announced = new Set<string>([DEMO_DESTINATION_ID]);
  const picks: (NarrationPick & { clockMs: number })[] = [];
  let lastAnnounceAt = -Infinity;
  const stepM = 5;
  for (let travelled = 0; travelled <= DEMO_ROUTE.total; travelled += stepM) {
    const clockMs = (travelled / DEMO_SPEED) * 1000;
    const now = new Date(2026, 11, 14, 0, 0, 0, startHour * 3600_000 + clockMs);
    const meal = mealKey(hourOf(now));
    const car = pointAt(DEMO_ROUTE, travelled);
    const pick = pickNarration({
      places: DEMO_PLACES,
      position: car.position,
      heading: car.heading,
      speed: DEMO_SPEED,
      meal,
      now,
      alertGroups: DEFAULT_PROFILE.alertGroups,
      radius: 'medio',
      announced,
      clockMs,
      lastAnnounceAt,
      scoreOf: (place, distance) => score(place, { meal, profile: DEFAULT_PROFILE, distance }),
    });
    if (pick) {
      announced.add(pick.place.id);
      lastAnnounceAt = clockMs;
      picks.push({ ...pick, clockMs });
    }
  }
  return picks;
}

describe('route helpers', () => {
  const route = makeRoute(
    [
      [0, 0],
      [0, 0.001],
      [0.001, 0.001],
    ],
    [
      [0, 'Rua A'],
      [1, 'Rua B'],
    ],
  );

  it('interpolates position, heading and street', () => {
    const half = pointAt(route, route.cumulative[1]! / 2);
    expect(half.position[1]).toBeCloseTo(0.0005, 6);
    expect(half.heading).toBeCloseTo(90, 0);
    expect(half.street).toBe('Rua A');
    const later = pointAt(route, route.total - 1);
    expect(later.heading).toBeCloseTo(0, 0);
    expect(later.street).toBe('Rua B');
  });

  it('clamps to the ends of the route', () => {
    expect(pointAt(route, -50).position).toEqual([0, 0]);
    expect(pointAt(route, route.total + 50).position).toEqual([0.001, 0.001]);
  });
});

describe('demo trip LAX → The Line Hotel (SPEC §10, Fase 2)', () => {
  const picks = drive(11.75);
  const sideOfPick = (id: string): Side | undefined =>
    picks.find((p) => p.place.id === id)?.narration.side;

  it('narrates the four landmarks on the correct side', () => {
    expect(sideOfPick('d7')).toBe('direita'); // Petersen Automotive Museum
    expect(sideOfPick('d9')).toBe('esquerda'); // LACMA
    expect(sideOfPick('d10')).toBe('esquerda'); // La Brea Tar Pits
    expect(sideOfPick('d16')).toBe('esquerda'); // The Wiltern
  });

  it('uses the "look to your right/left" wording', () => {
    const petersen = picks.find((p) => p.place.id === 'd7');
    expect(petersen?.narration.text).toMatch(
      /^Olhe para a sua direita: você está passando pelo Petersen Automotive Museum\./,
    );
    expect(petersen?.narration.text).toMatch(/Quer incluir no roteiro\?$/);
    const lacma = picks.find((p) => p.place.id === 'd9');
    expect(lacma?.narration.text).toMatch(/^Olhe para a sua esquerda:/);
  });

  it('narrates each place at most once and never the destination', () => {
    const ids = picks.map((p) => p.place.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(DEMO_DESTINATION_ID);
  });

  it('keeps at least 12 simulated seconds between narrations', () => {
    expect(picks.length).toBeGreaterThan(4);
    for (let i = 1; i < picks.length; i++) {
      expect(picks[i]!.clockMs - picks[i - 1]!.clockMs).toBeGreaterThanOrEqual(12_000);
    }
  });

  it('only narrates food that serves the current meal, unless it is an icon', () => {
    const lunch = drive(11.75).map((p) => p.place.id);
    expect(lunch).toContain('d2'); // In-N-Out serves lunch
    expect(lunch).toContain('d3'); // Randy's Donuts is an icon
    const breakfast = drive(8).map((p) => p.place.id);
    expect(breakfast).not.toContain('d2'); // In-N-Out does not serve breakfast
    expect(breakfast).toContain('d3');
  });
});
