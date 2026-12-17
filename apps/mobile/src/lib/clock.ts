import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';

interface ClockState {
  /** Simulated decimal hour (the route simulator), or null for the device clock. */
  simHour: number | null;
  setSimHour: (simHour: number | null) => void;
}

export const useClockStore = create<ClockState>()((set) => ({
  simHour: null,
  setSimHour: (simHour) => set({ simHour }),
}));

function dateAt(hour: number): Date {
  const date = new Date();
  const h = ((hour % 24) + 24) % 24;
  date.setHours(Math.floor(h), Math.floor((h % 1) * 60), 0, 0);
  return date;
}

/** Current time: the simulator's clock when it is running, otherwise the device's. */
export function nowDate(): Date {
  const { simHour } = useClockStore.getState();
  return simHour === null ? new Date() : dateAt(simHour);
}

/** Current time, refreshed every `intervalMs` (default 20 s) and whenever the simulated minute changes. */
export function useClock(intervalMs = 20_000): Date {
  const simMinute = useClockStore((s) => (s.simHour === null ? null : Math.floor(s.simHour * 60)));
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- tick and simMinute are the refresh triggers
  return useMemo(() => nowDate(), [tick, simMinute]);
}
