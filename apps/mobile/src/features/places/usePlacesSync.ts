import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { useLocationStore } from '@/features/map/locationStore';
import { useSimulatorStore } from '@/features/simulator/store';
import { isSupabaseConfigured } from '@/lib/env';
import type { LatLon } from '@/lib/geo';

import { fetchPlaces } from './api';
import { fetchRadius, shouldFetch, usePlacesStore, type PlacesStatus } from './store';

/** Loads places around the user and refreshes them as the user moves. Mount once. */
export function usePlacesSync(): void {
  const simulating = useSimulatorStore((s) => s.active);
  const position = useLocationStore((s) => s.position);
  const speed = useLocationStore((s) => s.speed);
  const addPlaces = usePlacesStore((s) => s.addPlaces);
  const hasPlaces = usePlacesStore((s) => s.places.length > 0);
  const setStatus = usePlacesStore((s) => s.setStatus);
  const [center, setCenter] = useState<{ position: LatLon; radius: number } | null>(null);
  const last = useRef<{ center: LatLon | null; at: number }>({ center: null, at: 0 });

  useEffect(() => {
    if (simulating) {
      // The demo trip brings its own places; start fresh when it ends.
      last.current = { center: null, at: 0 };
      return;
    }
    if (!position) return;
    const radius = fetchRadius(speed);
    const now = Date.now();
    if (
      shouldFetch({
        position,
        radius,
        lastCenter: last.current.center,
        lastAt: last.current.at,
        now,
      })
    ) {
      last.current = { center: position, at: now };
      setCenter({ position, radius });
    }
  }, [position, speed, simulating]);

  const query = useQuery({
    queryKey: [
      'places',
      center?.position[0].toFixed(4),
      center?.position[1].toFixed(4),
      center?.radius,
    ],
    queryFn: () => fetchPlaces(center!.position[0], center!.position[1], center!.radius),
    enabled: center !== null && isSupabaseConfigured && !simulating,
    staleTime: 5 * 60_000,
    retry: 1,
  });

  useEffect(() => {
    if (query.data && center && !simulating) addPlaces(query.data, center.position);
  }, [query.data, center, addPlaces, simulating]);

  let status: PlacesStatus = 'ready';
  if (simulating) status = 'ready';
  else if (!isSupabaseConfigured) status = 'unconfigured';
  else if (!position) status = 'waiting-location';
  else if (query.isError && !hasPlaces) status = 'error';
  else if (query.isPending && !hasPlaces) status = 'loading';

  useEffect(() => {
    setStatus(status);
  }, [status, setStatus]);
}
