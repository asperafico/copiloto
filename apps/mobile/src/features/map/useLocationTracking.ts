import * as Location from 'expo-location';
import { useEffect } from 'react';

import { useDrivingStore } from '@/features/driving/store';
import { useNarrationStore } from '@/features/narration/store';
import { useProfileStore } from '@/features/profile/store';
import { useSimulatorStore } from '@/features/simulator/store';
import { dist, type LatLon } from '@/lib/geo';

import { BACKGROUND_LOCATION_TASK } from './backgroundTask';
import { useLocationStore } from './locationStore';

const OPTIONS = { accuracy: Location.Accuracy.High, timeInterval: 2000, distanceInterval: 5 };

async function stopBackgroundUpdates(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
  }
}

/**
 * GPS tracking. Foreground by default; in driving mode, with the user's
 * consent and the system permission, it switches to background updates so
 * narration keeps working with the screen off. Paused while the simulator runs.
 */
export function useLocationTracking(): void {
  const consented = useProfileStore((s) => s.profile.onboarded && s.profile.consents.location);
  const backgroundConsent = useProfileStore((s) => s.profile.consents.backgroundLocation);
  const driving = useDrivingStore((s) => s.driving);
  const simulating = useSimulatorStore((s) => s.active);
  const setPermission = useLocationStore((s) => s.setPermission);
  const applyFix = useLocationStore((s) => s.applyFix);
  const wantBackground = driving && backgroundConsent;

  useEffect(() => {
    if (!consented || simulating) return;
    let subscription: Location.LocationSubscription | null = null;
    let background = false;
    let cancelled = false;

    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      setPermission(granted ? 'granted' : 'denied');
      if (!granted) return;

      if (wantBackground) {
        const permission = await Location.requestBackgroundPermissionsAsync();
        if (cancelled) return;
        if (permission.granted) {
          await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
            ...OPTIONS,
            activityType: Location.ActivityType.AutomotiveNavigation,
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
            foregroundService: {
              notificationTitle: 'Copiloto ativo',
              notificationBody: 'Avisando por voz o que há no caminho.',
            },
          });
          background = true;
          if (cancelled) await stopBackgroundUpdates();
          return;
        }
      }

      const sub = await Location.watchPositionAsync(OPTIONS, (location) => {
        applyFix({
          position: [location.coords.latitude, location.coords.longitude],
          heading: location.coords.heading,
          speed: location.coords.speed,
          timestamp: location.timestamp,
        });
      });
      if (cancelled) sub.remove();
      else subscription = sub;
    })().catch((error: unknown) => {
      console.warn('Falha ao iniciar o GPS', error);
      setPermission('denied');
    });

    return () => {
      cancelled = true;
      subscription?.remove();
      if (background) stopBackgroundUpdates().catch(() => {});
    };
  }, [consented, simulating, wantBackground, setPermission, applyFix]);
}

/** Keeps the street and city names up to date (device geocoder, no API key). */
export function useStreetName(): void {
  const simulating = useSimulatorStore((s) => s.active);

  useEffect(() => {
    if (simulating) return;
    let last: LatLon | null = null;
    let busy = false;
    return useLocationStore.subscribe((state) => {
      const position = state.position;
      if (!position || busy || (last && dist(last, position) < 120)) return;
      last = position;
      busy = true;
      Location.reverseGeocodeAsync({ latitude: position[0], longitude: position[1] })
        .then(([address]) => {
          if (useSimulatorStore.getState().active) return;
          useNarrationStore
            .getState()
            .setStreet(address?.street ?? '', address?.city ?? address?.subregion ?? '');
        })
        .catch(() => {})
        .finally(() => {
          busy = false;
        });
    });
  }, [simulating]);
}
