import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

/** Stands in for the Mapbox map until Phase 1. */
export function MapPlaceholder() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.header}>
        <Text style={styles.logo}>🧭 Copiloto</Text>
        <Link href="/ajustes" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="Ajustes" hitSlop={12}>
            <Text style={styles.icon}>⚙️</Text>
          </Pressable>
        </Link>
      </View>
      <View style={styles.body}>
        <Text style={styles.emoji}>🗺️</Text>
        <Text style={styles.hint}>O mapa entra na Fase 1.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 45, backgroundColor: colors.bg, paddingHorizontal: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { color: colors.text, fontSize: 20, fontWeight: '800' },
  icon: { fontSize: 22 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 44 },
  hint: { color: colors.muted, marginTop: spacing.sm },
});
