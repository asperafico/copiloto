import { useLocationStore } from '@/features/map/locationStore';
import { useMealPromptStore } from '@/features/meals/promptStore';
import { useNarrationStore } from '@/features/narration/store';
import { usePlacesStore } from '@/features/places/store';
import { useProfileStore } from '@/features/profile/store';
import { useClockStore } from '@/lib/clock';
import { isSpeaking, speak, stopSpeaking } from '@/lib/speech';

import { DEMO_CITY, DEMO_DESTINATION_ID, DEMO_PLACES, DEMO_ROUTE, DEMO_SPEED } from './demoData';
import { pointAt } from './route';
import { useSimulatorStore } from './store';

const TICK_MS = 200;
let timer: ReturnType<typeof setInterval> | null = null;

const voiceOn = (): boolean => useProfileStore.getState().profile.consents.voice;

function applyPosition(travelled: number, speed: number): void {
  const point = pointAt(DEMO_ROUTE, travelled);
  useNarrationStore.getState().setStreet(point.street, DEMO_CITY);
  useLocationStore.setState({ position: point.position, heading: point.heading, speed });
}

function syncClock(): void {
  const { startHour, elapsed } = useSimulatorStore.getState();
  useClockStore.getState().setSimHour((startHour + elapsed / 3600) % 24);
}

function tick(): void {
  const sim = useSimulatorStore.getState();
  if (!sim.active || !sim.playing || sim.arrived) return;
  // Wait while a narration is being read (prototype: "pausar enquanto narra").
  if (Date.now() < sim.holdUntil || isSpeaking()) {
    if (useLocationStore.getState().speed !== 0) applyPosition(sim.travelled, 0);
    return;
  }
  const dt = (TICK_MS / 1000) * sim.multiplier;
  const travelled = Math.min(DEMO_ROUTE.total, sim.travelled + DEMO_SPEED * dt);
  sim.patch({ travelled, elapsed: sim.elapsed + dt });
  syncClock();
  if (travelled >= DEMO_ROUTE.total) {
    applyPosition(travelled, 0);
    sim.patch({ playing: false, arrived: true });
    if (voiceOn()) void speak('Você chegou ao The Line Hotel, em Koreatown.');
    return;
  }
  applyPosition(travelled, DEMO_SPEED);
}

/** Puts the car back at LAX with the demo places loaded. */
export function resetSimulator(): void {
  stopSpeaking();
  const sim = useSimulatorStore.getState();
  sim.patch({
    travelled: 0,
    elapsed: 0,
    playing: false,
    arrived: false,
    holdUntil: 0,
    welcomed: false,
  });
  usePlacesStore.getState().setPlaces(DEMO_PLACES);
  useNarrationStore.getState().resetTrip([DEMO_DESTINATION_ID]);
  useMealPromptStore.getState().reset();
  syncClock();
  applyPosition(0, 0);
}

export function startSimulator(): void {
  useSimulatorStore.getState().patch({ active: true });
  resetSimulator();
  timer ??= setInterval(tick, TICK_MS);
}

export function stopSimulator(): void {
  if (timer) clearInterval(timer);
  timer = null;
  stopSpeaking();
  useSimulatorStore.getState().patch({ active: false, playing: false });
  useClockStore.getState().setSimHour(null);
  usePlacesStore.getState().setPlaces([]);
  useNarrationStore.getState().resetTrip();
  useNarrationStore.getState().setStreet('', '');
  useMealPromptStore.getState().reset();
  useLocationStore.setState({ position: null, heading: 0, speed: 0, anchor: null });
}

export function togglePlay(): void {
  const sim = useSimulatorStore.getState();
  if (sim.arrived) resetSimulator();
  const playing = !useSimulatorStore.getState().playing;
  useSimulatorStore.getState().patch({ playing, holdUntil: 0 });
  if (!playing) {
    applyPosition(useSimulatorStore.getState().travelled, 0);
    return;
  }
  if (!useSimulatorStore.getState().welcomed) {
    useSimulatorStore.getState().patch({ welcomed: true });
    if (voiceOn()) {
      void speak(
        'Bem-vindo a Los Angeles! Eu sou seu copiloto. Vou avisar quando passarmos por algo interessante, à direita ou à esquerda, e sugerir onde comer conforme o horário. Você sempre decide.',
      );
    }
  }
}

/** Jumps the simulated clock to `hour`, keeping the car where it is. */
export function setSimulatorHour(hour: number): void {
  const sim = useSimulatorStore.getState();
  sim.patch({ startHour: hour - sim.elapsed / 3600 });
  useMealPromptStore.getState().reset();
  syncClock();
}
