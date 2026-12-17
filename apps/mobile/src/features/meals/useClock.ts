import { useEffect, useState } from 'react';

/** Current device time, refreshed every `intervalMs` (default 20 s). */
export function useClock(intervalMs = 20_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
