import type { LocationObject } from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { useLocationStore } from './locationStore';

export const BACKGROUND_LOCATION_TASK = 'copiloto-background-location';

/**
 * Receives location updates while the app is in the background (driving mode
 * with the screen off). Must be defined at module scope and imported at startup.
 */
TaskManager.defineTask<{ locations?: LocationObject[] }>(
  BACKGROUND_LOCATION_TASK,
  async ({ data, error }) => {
    if (error || !data?.locations) return;
    const { applyFix } = useLocationStore.getState();
    for (const location of data.locations) {
      applyFix({
        position: [location.coords.latitude, location.coords.longitude],
        heading: location.coords.heading,
        speed: location.coords.speed,
        timestamp: location.timestamp,
      });
    }
  },
);
