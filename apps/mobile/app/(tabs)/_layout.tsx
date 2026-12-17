import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDrivingStore } from '@/features/driving/store';
import { MapPanel } from '@/features/map/MapPanel';
import { useLocationTracking, useStreetName } from '@/features/map/useLocationTracking';
import { useMealPrompt } from '@/features/meals/useMealPrompt';
import { SuggestionCard } from '@/features/places/SuggestionCard';
import { usePlacesSync } from '@/features/places/usePlacesSync';
import { useRanking } from '@/features/ranking/useRanking';
import { SimulatorBar } from '@/features/simulator/SimulatorBar';
import { useSimulatorStore } from '@/features/simulator/store';
import { colors } from '@/theme';

const KEEP_AWAKE_TAG = 'driving-mode';

/** Map fixed on top, tabbed panel below. In driving mode the map takes the whole screen. */
export default function TabsLayout() {
  useLocationTracking();
  useStreetName();
  usePlacesSync();
  const ranking = useRanking();
  useMealPrompt(ranking);
  const driving = useDrivingStore((s) => s.driving);
  const simulating = useSimulatorStore((s) => s.active);

  useEffect(() => {
    if (!driving) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [driving]);

  return (
    <View style={styles.root}>
      <MapPanel places={ranking.places} meal={ranking.meal} bottomInset={driving ? 160 : 0} />
      {simulating ? <SimulatorBar /> : null}
      <View style={[styles.sheet, driving && styles.hidden]}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarPosition: 'top',
            tabBarIcon: () => null,
            tabBarIconStyle: { display: 'none' },
            tabBarActiveTintColor: colors.text,
            tabBarInactiveTintColor: colors.muted,
            tabBarLabelStyle: { fontSize: 14, fontWeight: '600' },
            tabBarStyle: { backgroundColor: colors.panel, borderBottomColor: colors.border },
            sceneStyle: { backgroundColor: colors.panel },
          }}
        >
          <Tabs.Screen name="index" options={{ title: 'Agora' }} />
          <Tabs.Screen name="explorar" options={{ title: 'Explorar' }} />
          <Tabs.Screen name="roteiro" options={{ title: 'Roteiro' }} />
          <Tabs.Screen name="guia" options={{ title: 'Guia IA' }} />
          <Tabs.Screen name="voce" options={{ title: 'Você' }} />
        </Tabs>
      </View>
      <SuggestionCard ranking={ranking} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  sheet: { flex: 55 },
  hidden: { display: 'none' },
});
