import * as Location from 'expo-location';
import { useEffect } from 'react';

import { useProfileStore } from '@/features/profile/store';

import { useLocationStore } from './locationStore';

/** Foreground GPS tracking. Asks for permission only after the user consented in onboarding. */
export function useLocationTracking(): void {
  const consented = useProfileStore((s) => s.profile.onboarded && s.profile.consents.location);
  const setPermission = useLocationStore((s) => s.setPermission);
  const applyFix = useLocationStore((s) => s.applyFix);

  useEffect(() => {
    if (!consented) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      setPermission(granted ? 'granted' : 'denied');
      if (!granted) return;
      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 2000, distanceInterval: 5 },
        (location) => {
          applyFix({
            position: [location.coords.latitude, location.coords.longitude],
            heading: location.coords.heading,
            speed: location.coords.speed,
            timestamp: location.timestamp,
          });
        },
      );
      if (cancelled) sub.remove();
      else subscription = sub;
    })().catch((error: unknown) => {
      console.warn('Falha ao iniciar o GPS', error);
      setPermission('denied');
    });

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [consented, setPermission, applyFix]);
}
