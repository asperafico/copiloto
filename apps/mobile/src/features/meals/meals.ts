/** Meal periods by local time (SPEC §3), ported from the prototype. */

import type { OpeningHours, Place } from '@/features/places/types';

export type MealKey = 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'late';

export interface MealInfo {
  label: string;
  emoji: string;
  short: string;
}

export const MEALS: Record<MealKey, MealInfo> = {
  breakfast: { label: 'café da manhã', emoji: '☕', short: 'Café' },
  lunch: { label: 'almoço', emoji: '🍝', short: 'Almoço' },
  snack: { label: 'café da tarde', emoji: '🥐', short: 'Lanche' },
  dinner: { label: 'jantar', emoji: '🍷', short: 'Jantar' },
  late: { label: 'lanche da madrugada', emoji: '🌙', short: 'Madrugada' },
};

/** Decimal local hour (13.5 = 13:30). */
export function hourOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60;
}

export function mealKey(hour: number): MealKey {
  if (hour >= 6 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 15 && hour < 18) return 'snack';
  if (hour >= 18 && hour < 23) return 'dinner';
  return 'late';
}

export function dayPart(hour: number): 'Manhã' | 'Tarde' | 'Noite' | 'Madrugada' {
  if (hour >= 5 && hour < 12) return 'Manhã';
  if (hour >= 12 && hour < 18) return 'Tarde';
  if (hour >= 18 && hour < 23) return 'Noite';
  return 'Madrugada';
}

export function fmtHour(hour: number): string {
  const h = String(Math.floor(hour)).padStart(2, '0');
  const m = String(Math.floor((hour % 1) * 60)).padStart(2, '0');
  return `${h}:${m}`;
}

const MINUTES_PER_WEEK = 7 * 24 * 60;

const weekMinute = (day: number, hour: number, minute: number): number =>
  day * 24 * 60 + hour * 60 + minute;

/**
 * Whether a place is open at `date` (device local time, which is the place's
 * local time while the user is there). Returns null when hours are unknown.
 */
export function isOpenNow(hours: OpeningHours | undefined, date: Date): boolean | null {
  if (!hours) return null;
  if (hours.always) return true;
  const periods = hours.periods;
  if (!periods || periods.length === 0) return null;
  const now = weekMinute(date.getDay(), date.getHours(), date.getMinutes());
  for (const period of periods) {
    // Google represents "always open" as a single period with no close.
    if (!period.close) return true;
    const open = weekMinute(period.open.day, period.open.hour, period.open.minute);
    let close = weekMinute(period.close.day, period.close.hour, period.close.minute);
    if (close <= open) close += MINUTES_PER_WEEK; // wraps past Saturday midnight
    if (
      (now >= open && now < close) ||
      (now + MINUTES_PER_WEEK >= open && now + MINUTES_PER_WEEK < close)
    ) {
      return true;
    }
  }
  return false;
}

/** SPEC §3: only suggest places that are open now when opening hours are known. */
export function isSuggestable(place: Pick<Place, 'hours'>, date: Date): boolean {
  return isOpenNow(place.hours, date) !== false;
}

export const servesMeal = (place: Pick<Place, 'meals'>, meal: MealKey): boolean =>
  place.meals.includes(meal);

/** Minutes before the user's usual meal time at which the meal card shows (SPEC §3). */
export const LEARNED_LEAD_MINUTES = 35;

export interface MealPromptInput {
  hour: number;
  /** Meal period of the last card shown (or deliberately skipped). */
  lastMeal: MealKey | null;
  /** Median hour the user usually has this meal (needs >= 2 records), if known. */
  learnedHour?: number | null;
  /** True when the user said they have breakfast at the hotel or skip it. */
  skipsBreakfast?: boolean;
  /** False when the user turned off food suggestions. */
  foodAlertsEnabled?: boolean;
}

export type MealPromptDecision =
  { action: 'show'; meal: MealKey } | { action: 'skip'; meal: MealKey } | { action: 'wait' };

/**
 * Decides whether the meal card should appear now.
 * - `show`: the period changed and it is time to suggest.
 * - `skip`: mark the period as handled without showing anything.
 * - `wait`: nothing to do yet.
 */
export function mealPromptDecision(input: MealPromptInput): MealPromptDecision {
  const meal = mealKey(input.hour);
  if (meal === input.lastMeal) return { action: 'wait' };
  if (input.foodAlertsEnabled === false) return { action: 'wait' };
  if (meal === 'breakfast' && input.skipsBreakfast) return { action: 'skip', meal };
  if (input.learnedHour != null && input.hour < input.learnedHour - LEARNED_LEAD_MINUTES / 60) {
    return { action: 'wait' };
  }
  return { action: 'show', meal };
}

export function mealIntro(meal: MealKey, hour: number): string {
  const t = fmtHour(hour);
  switch (meal) {
    case 'breakfast':
      return `Bom dia! São ${t}, hora do café da manhã.`;
    case 'lunch':
      return `Já são ${t}: hora do almoço.`;
    case 'snack':
      return `São ${t} — que tal um café da tarde?`;
    case 'dinner':
      return `São ${t}, hora de pensar no jantar.`;
    case 'late':
      return 'Já é tarde — ainda tem lugar aberto por perto.';
  }
}
