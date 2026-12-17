/** "Look to your right" narration (SPEC §4), ported from the prototype. */

import { isSuggestable, MEALS, servesMeal, type MealKey } from '@/features/meals/meals';
import {
  groupOf,
  isFoodPlace,
  type Category,
  type Group,
  type Place,
} from '@/features/places/types';
import type { RadiusPref } from '@/features/profile/types';
import {
  dist,
  fmtDist,
  relative,
  sideOf,
  type LatLon,
  type RelativePosition,
  type Side,
} from '@/lib/geo';

/** Base alert radius per category, in metres. */
export const BASE_RADIUS: Record<Category, number> = {
  attraction: 450,
  museum: 450,
  historic: 300,
  viewpoint: 900,
  park: 650,
  shopping: 350,
  hotel: 220,
  food: 240,
  cafe: 240,
  bar: 150,
};

export const RADIUS_FACTOR: Record<RadiusPref, number> = { curto: 0.6, medio: 1, longo: 1.6 };

/** Above this speed (m/s) the user counts as moving and sides are announced. */
export const MOVING_SPEED = 2;
export const COOLDOWN_MS = 12_000;
export const MIN_SCORE = -2;
/** No narration when a navigation manoeuvre is closer than this (metres). */
export const MANEUVER_QUIET_M = 200;

export interface Narration {
  side: Side;
  text: string;
}

export function narrationFor(
  place: Place,
  rel: RelativePosition,
  distance: number,
  ctx: { moving: boolean; meal: MealKey },
): Narration {
  const side = sideOf(rel);
  const food = isFoodPlace(place);
  const farAhead = side === 'frente' && rel.fwd > 90;
  let lead: string;
  if (ctx.moving) {
    if (side === 'frente')
      lead = farAhead ? `Logo à frente, a ${fmtDist(rel.fwd)}` : 'Bem à sua frente';
    else if (side === 'atras') lead = 'Ficou logo atrás';
    else lead = `Olhe para a sua ${side}`;
  } else {
    lead = `Perto de você, a ${fmtDist(distance)}`;
  }
  let verb = 'fica o';
  if (ctx.moving) {
    if (farAhead) verb = 'vamos passar pelo';
    else if (side === 'atras') verb = 'acabamos de passar pelo';
    else verb = 'você está passando pelo';
  }
  let text = `${lead}: ${verb} ${place.name}.`;
  if (place.desc) text += ` ${place.desc}`;
  if (food && servesMeal(place, ctx.meal)) text += ` Boa opção para o ${MEALS[ctx.meal].label}.`;
  text += food ? ' Quer parar?' : ' Quer incluir no roteiro?';
  return { side, text };
}

export interface NarrationInput {
  places: readonly Place[];
  position: LatLon;
  heading: number;
  /** Metres per second. */
  speed: number;
  meal: MealKey;
  now: Date;
  alertGroups: readonly Group[];
  radius: RadiusPref;
  /** Places already narrated on this trip. */
  announced: ReadonlySet<string>;
  /** Milliseconds on the same clock as `lastAnnounceAt`. */
  clockMs: number;
  lastAnnounceAt: number;
  cooldownMs?: number;
  /** Distance to the next navigation manoeuvre, when navigating. */
  maneuverDistance?: number | null;
  speaking?: boolean;
  /** Score of a place at a given straight-line distance (SPEC §5). */
  scoreOf: (place: Place, distance: number) => number;
}

export interface NarrationPick {
  place: Place;
  rel: RelativePosition;
  distance: number;
  score: number;
  narration: Narration;
}

/** True when the place is inside its trigger zone (SPEC §4). */
export function inTriggerZone(
  place: Pick<Place, 'cat'>,
  rel: RelativePosition,
  distance: number,
  moving: boolean,
  radius: RadiusPref,
): boolean {
  const r = BASE_RADIUS[place.cat] * RADIUS_FACTOR[radius] * (moving ? 1 : 0.5);
  if (moving) return rel.fwd > -90 && rel.fwd < 110 && Math.abs(rel.lat) < r;
  return distance < r;
}

/** Picks the best place to narrate right now, or null. Each place is narrated once per trip. */
export function pickNarration(input: NarrationInput): NarrationPick | null {
  if (input.speaking) return null;
  if (input.maneuverDistance != null && input.maneuverDistance < MANEUVER_QUIET_M) return null;
  if (input.clockMs - input.lastAnnounceAt < (input.cooldownMs ?? COOLDOWN_MS)) return null;

  const moving = input.speed > MOVING_SPEED;
  let best: Omit<NarrationPick, 'narration'> | null = null;
  for (const place of input.places) {
    if (input.announced.has(place.id)) continue;
    if (!input.alertGroups.includes(groupOf(place))) continue;
    if (isFoodPlace(place)) {
      // Food is only narrated if it serves the current meal (or is an icon) and is not closed.
      if (!place.iconic && !servesMeal(place, input.meal)) continue;
      if (!isSuggestable(place, input.now)) continue;
    }
    const target: LatLon = [place.lat, place.lon];
    const distance = dist(input.position, target);
    const rel = relative(input.position, input.heading, target);
    if (!inTriggerZone(place, rel, distance, moving, input.radius)) continue;
    const score = input.scoreOf(place, distance);
    if (score < MIN_SCORE) continue;
    if (!best || score > best.score) best = { place, rel, distance, score };
  }
  if (!best) return null;
  return {
    ...best,
    narration: narrationFor(best.place, best.rel, best.distance, { moving, meal: input.meal }),
  };
}

export type CardSource = 'auto' | 'manual' | 'meal';

/**
 * Whether a new automatic narration may replace the open card: never a card
 * the user opened; automatic and meal cards only after `minAgeMs`.
 */
export function canReplaceCard(
  open: { source: CardSource; openedAt: number } | null,
  nowMs: number,
  minAgeMs = 9000,
): boolean {
  if (!open) return true;
  if (open.source === 'manual') return false;
  return nowMs - open.openedAt > minAgeMs;
}

export const SIDE_BADGE: Record<Side, string> = {
  direita: '➡ à direita',
  esquerda: '⬅ à esquerda',
  frente: '⬆ à frente',
  atras: '⬇ ficou para trás',
};
