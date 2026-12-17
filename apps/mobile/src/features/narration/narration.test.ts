import { makePlace } from '@/features/places/testing';
import type { LatLon } from '@/lib/geo';

import {
  canReplaceCard,
  inTriggerZone,
  narrationFor,
  pickNarration,
  type NarrationInput,
} from './narration';

// Car heading north; ~0.0009° of latitude ≈ 100 m, ~0.0011° of longitude ≈ 100 m here.
const car: LatLon = [34.0622, -118.36];
const noon = new Date(2026, 11, 14, 12, 0);
const museumRight = makePlace({ id: 'm', name: 'Museu', cat: 'museum', lon: -118.3589 });
const museumLeft = makePlace({ id: 'l', name: 'Galeria', cat: 'museum', lon: -118.3611 });

const input = (overrides: Partial<NarrationInput> = {}): NarrationInput => ({
  places: [museumRight],
  position: car,
  heading: 0,
  speed: 13,
  meal: 'lunch',
  now: noon,
  alertGroups: ['comer', 'museus', 'atracoes'],
  radius: 'medio',
  announced: new Set(),
  clockMs: 100_000,
  lastAnnounceAt: -Infinity,
  scoreOf: () => 1,
  ...overrides,
});

describe('inTriggerZone', () => {
  it('uses the lateral distance while moving and the radius while stopped', () => {
    expect(inTriggerZone({ cat: 'museum' }, { fwd: 0, lat: 400 }, 400, true, 'medio')).toBe(true);
    expect(inTriggerZone({ cat: 'museum' }, { fwd: 0, lat: 500 }, 500, true, 'medio')).toBe(false);
    expect(inTriggerZone({ cat: 'museum' }, { fwd: 150, lat: 50 }, 158, true, 'medio')).toBe(false);
    expect(inTriggerZone({ cat: 'museum' }, { fwd: -100, lat: 50 }, 112, true, 'medio')).toBe(
      false,
    );
    // Stopped: half the radius, any direction.
    expect(inTriggerZone({ cat: 'museum' }, { fwd: -100, lat: 50 }, 112, false, 'medio')).toBe(
      true,
    );
    expect(inTriggerZone({ cat: 'museum' }, { fwd: 0, lat: 300 }, 300, false, 'medio')).toBe(false);
  });

  it('scales with the radius preference', () => {
    expect(inTriggerZone({ cat: 'museum' }, { fwd: 0, lat: 400 }, 400, true, 'curto')).toBe(false);
    expect(inTriggerZone({ cat: 'museum' }, { fwd: 0, lat: 600 }, 600, true, 'longo')).toBe(true);
  });
});

describe('pickNarration', () => {
  it('announces the side the place is on', () => {
    expect(pickNarration(input())?.narration.side).toBe('direita');
    expect(pickNarration(input({ places: [museumLeft] }))?.narration.side).toBe('esquerda');
    // Driving south, the same place is on the other side.
    expect(pickNarration(input({ heading: 180 }))?.narration.side).toBe('esquerda');
  });

  it('narrates each place once per trip', () => {
    expect(pickNarration(input({ announced: new Set(['m']) }))).toBeNull();
  });

  it('waits 12 s between narrations', () => {
    expect(pickNarration(input({ lastAnnounceAt: 100_000 - 11_000 }))).toBeNull();
    expect(pickNarration(input({ lastAnnounceAt: 100_000 - 12_001 }))).not.toBeNull();
  });

  it('stays quiet near a manoeuvre and while speaking', () => {
    expect(pickNarration(input({ maneuverDistance: 150 }))).toBeNull();
    expect(pickNarration(input({ maneuverDistance: 250 }))).not.toBeNull();
    expect(pickNarration(input({ speaking: true }))).toBeNull();
  });

  it('respects disabled groups and the minimum score', () => {
    expect(pickNarration(input({ alertGroups: ['comer'] }))).toBeNull();
    expect(pickNarration(input({ scoreOf: () => -2.5 }))).toBeNull();
  });

  it('only narrates food that serves the current meal, unless it is an icon', () => {
    const dinner = makePlace({ id: 'f', cat: 'food', meals: ['dinner'], lon: -118.359 });
    expect(pickNarration(input({ places: [dinner] }))).toBeNull();
    expect(pickNarration(input({ places: [{ ...dinner, iconic: true }] }))).not.toBeNull();
    expect(pickNarration(input({ places: [dinner], meal: 'dinner' }))).not.toBeNull();
  });

  it('picks the highest score among candidates', () => {
    const pick = pickNarration(
      input({ places: [museumRight, museumLeft], scoreOf: (p) => (p.id === 'l' ? 5 : 1) }),
    );
    expect(pick?.place.id).toBe('l');
  });
});

describe('narrationFor', () => {
  it('speaks sides only when moving', () => {
    const moving = narrationFor(museumRight, { fwd: 0, lat: 200 }, 200, {
      moving: true,
      meal: 'lunch',
    });
    expect(moving.text).toBe(
      'Olhe para a sua direita: você está passando pelo Museu. Quer incluir no roteiro?',
    );
    const stopped = narrationFor(museumRight, { fwd: 0, lat: 200 }, 200, {
      moving: false,
      meal: 'lunch',
    });
    expect(stopped.text).toMatch(/^Perto de você, a 200 m: fica o Museu\./);
  });

  it('offers a stop for food that serves the meal', () => {
    const cafe = makePlace({ id: 'c', name: 'Café', cat: 'cafe', meals: ['lunch'] });
    const { text } = narrationFor(cafe, { fwd: 0, lat: -50 }, 50, { moving: true, meal: 'lunch' });
    expect(text).toBe(
      'Olhe para a sua esquerda: você está passando pelo Café. Boa opção para o almoço. Quer parar?',
    );
  });
});

describe('canReplaceCard', () => {
  it('never replaces a card the user opened, and waits for automatic ones', () => {
    expect(canReplaceCard(null, 0)).toBe(true);
    expect(canReplaceCard({ source: 'manual', openedAt: 0 }, 60_000)).toBe(false);
    expect(canReplaceCard({ source: 'auto', openedAt: 0 }, 8000)).toBe(false);
    expect(canReplaceCard({ source: 'auto', openedAt: 0 }, 9001)).toBe(true);
    expect(canReplaceCard({ source: 'meal', openedAt: 0 }, 3001, 3000)).toBe(true);
  });
});
