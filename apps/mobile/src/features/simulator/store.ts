import { create } from 'zustand';

interface SimulatorState {
  /** True while the demo trip replaces the real GPS and places. */
  active: boolean;
  playing: boolean;
  arrived: boolean;
  /** Time multiplier: 1, 5, 10 or 25. */
  multiplier: number;
  /** Metres travelled along the demo route. */
  travelled: number;
  /** Simulated seconds since the trip started (does not advance while paused). */
  elapsed: number;
  /** Decimal hour the simulated clock started at. */
  startHour: number;
  /** Real-time timestamp until which the car waits (while a narration is read). */
  holdUntil: number;
  welcomed: boolean;
  patch: (patch: Partial<SimulatorState>) => void;
}

export const useSimulatorStore = create<SimulatorState>()((set) => ({
  active: false,
  playing: false,
  arrived: false,
  multiplier: 10,
  travelled: 0,
  elapsed: 0,
  startHour: 11.75,
  holdUntil: 0,
  welcomed: false,
  patch: (patch) => set(patch),
}));
