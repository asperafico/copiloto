import { useEffect } from 'react';

import { usePlacesStore } from '@/features/places/store';
import { useProfile } from '@/features/profile/store';
import type { RankingContext } from '@/features/ranking/useRanking';

import { mealPromptDecision } from './meals';
import { useMealPromptStore } from './promptStore';

/** Opens the meal card when the meal period changes (SPEC §3). */
export function useMealPrompt(ranking: RankingContext): void {
  const profile = useProfile();
  const lastMeal = useMealPromptStore((s) => s.lastMeal);
  const show = useMealPromptStore((s) => s.show);
  const skip = useMealPromptStore((s) => s.skip);
  const select = usePlacesStore((s) => s.select);
  const { hour, position, mealTop3 } = ranking;

  useEffect(() => {
    if (!position) return;
    const decision = mealPromptDecision({
      hour,
      lastMeal,
      foodAlertsEnabled: profile.alertGroups.includes('comer'),
      // learnedHour and skipsBreakfast come from the learning engine (Phase 4).
    });
    if (decision.action === 'skip') skip(decision.meal);
    if (decision.action !== 'show') return;
    // Wait for places: the period is only marked as handled once there is something to show.
    if (mealTop3().length === 0) return;
    select(null);
    show(decision.meal);
  }, [hour, position, lastMeal, profile.alertGroups, mealTop3, show, skip, select]);
}
