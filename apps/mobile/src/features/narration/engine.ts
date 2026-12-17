/**
 * Narration engine: runs on every location update, outside React, so it also
 * works with the screen off (background location).
 */

import { useLocationStore } from '@/features/map/locationStore';
import { fmtHour, hourOf, mealKey } from '@/features/meals/meals';
import { useMealPromptStore } from '@/features/meals/promptStore';
import { usePlacesStore } from '@/features/places/store';
import { useProfileStore } from '@/features/profile/store';
import { score } from '@/features/ranking/score';
import { useSimulatorStore } from '@/features/simulator/store';
import { nowDate } from '@/lib/clock';
import { isSpeaking, speak } from '@/lib/speech';

import { canReplaceCard, pickNarration, type CardSource } from './narration';
import { useNarrationStore } from './store';

/** Clock used for the 12 s interval: simulated time in the simulator, device time otherwise. */
function narrationClockMs(): number {
  const sim = useSimulatorStore.getState();
  return sim.active ? sim.elapsed * 1000 : Date.now();
}

function openCard(): { source: CardSource; openedAt: number } | null {
  const places = usePlacesStore.getState();
  if (places.selectedId) return { source: places.selectedSource, openedAt: places.selectedAt };
  const meal = useMealPromptStore.getState();
  if (meal.open) return { source: 'meal', openedAt: meal.openedAt };
  return null;
}

export function narrationTick(): void {
  const { profile } = useProfileStore.getState();
  if (!profile.autoNarrate) return;
  const location = useLocationStore.getState();
  if (!location.position) return;
  const sim = useSimulatorStore.getState();
  // In the simulator cards turn over faster, as in the prototype's demo.
  if (!canReplaceCard(openCard(), Date.now(), sim.active ? 3000 : 9000)) return;
  if (sim.active && Date.now() < sim.holdUntil) return;

  const narration = useNarrationStore.getState();
  const now = nowDate();
  const meal = mealKey(hourOf(now));
  const clockMs = narrationClockMs();
  const pick = pickNarration({
    places: usePlacesStore.getState().places,
    position: location.position,
    heading: location.heading,
    speed: location.speed,
    meal,
    now,
    alertGroups: profile.alertGroups,
    radius: profile.radius,
    announced: new Set(narration.announced),
    clockMs,
    lastAnnounceAt: narration.lastAnnounceAt,
    maneuverDistance: null, // navigation arrives in Phase 3
    speaking: isSpeaking(),
    scoreOf: (place, distance) => score(place, { meal, profile, distance }),
  });
  if (!pick) return;

  narration.announce({
    placeId: pick.place.id,
    side: pick.narration.side,
    text: pick.narration.text,
    clockMs,
    log: { time: fmtHour(hourOf(now)), name: pick.place.name, side: pick.narration.side },
  });
  useMealPromptStore.getState().close();
  usePlacesStore.getState().select(pick.place.id, 'auto');

  const voice = profile.consents.voice;
  if (sim.active) {
    // Give time to read the card; with voice on, the car also waits for the speech to end.
    sim.patch({ holdUntil: Date.now() + (voice ? 2500 : 5000) });
  }
  if (voice) void speak(pick.narration.text);
}

/** Starts reacting to location updates. Returns a function that stops it. */
export function startNarrationEngine(): () => void {
  return useLocationStore.subscribe((state, previous) => {
    if (state.position !== previous.position) narrationTick();
  });
}
