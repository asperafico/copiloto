import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { MapPlaceholder } from '@/components/MapPlaceholder';
import { colors } from '@/theme';

/** Map fixed on top, tabbed panel below (same layout as the prototype). */
export default function TabsLayout() {
  return (
    <View style={styles.root}>
      <MapPlaceholder />
      <View style={styles.sheet}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  sheet: { flex: 55 },
});
