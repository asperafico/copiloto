import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { GROUPS, type Group } from '@/features/places/types';
import { Chips, ProfileForm } from '@/features/profile/ProfileForm';
import { useProfileStore } from '@/features/profile/store';
import { syncProfile } from '@/features/profile/sync';
import type { RadiusPref } from '@/features/profile/types';
import { startSimulator, stopSimulator } from '@/features/simulator/runner';
import { useSimulatorStore } from '@/features/simulator/store';
import { colors, spacing } from '@/theme';

const GROUP_OPTIONS = Object.entries(GROUPS) as [Group, string][];
const RADIUS_OPTIONS: readonly (readonly [RadiusPref, string])[] = [
  ['curto', 'Curto'],
  ['medio', 'Médio'],
  ['longo', 'Longo'],
];

export default function SettingsScreen() {
  const router = useRouter();
  const profile = useProfileStore((s) => s.profile);
  const update = useProfileStore((s) => s.update);
  const simulating = useSimulatorStore((s) => s.active);

  // Save to the server when leaving the screen; the local copy updates instantly.
  useEffect(
    () => () => {
      syncProfile(useProfileStore.getState().profile).catch(() => {});
    },
    [],
  );

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Narração</Text>
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Avisar ao passar pelos lugares</Text>
          <Text style={styles.note}>Diz o que há à direita e à esquerda, uma vez por viagem.</Text>
        </View>
        <Switch
          value={profile.autoNarrate}
          onValueChange={(autoNarrate) => update({ autoNarrate })}
        />
      </View>
      <Text style={styles.label}>Avisar sobre</Text>
      <Chips
        options={GROUP_OPTIONS}
        isSelected={(group) => profile.alertGroups.includes(group)}
        onPress={(group) =>
          update({
            alertGroups: profile.alertGroups.includes(group)
              ? profile.alertGroups.filter((g) => g !== group)
              : [...profile.alertGroups, group],
          })
        }
      />
      <Text style={styles.label}>Distância dos avisos</Text>
      <Chips
        options={RADIUS_OPTIONS}
        isSelected={(radius) => profile.radius === radius}
        onPress={(radius) => update({ radius })}
      />
      <Text style={styles.note}>
        O Copiloto só sugere: sempre pede sua confirmação antes de navegar ou mudar a rota.
      </Text>

      <Text style={[styles.title, styles.section]}>Viagem de demonstração</Text>
      <Text style={styles.note}>
        Simula uma viagem do aeroporto de Los Angeles até o hotel, para testar a narração sem sair
        de casa.
      </Text>
      <Pressable
        style={styles.button}
        accessibilityRole="button"
        onPress={() => {
          if (simulating) stopSimulator();
          else startSimulator();
          router.back();
        }}
      >
        <Text style={styles.buttonText}>
          {simulating ? 'Fechar o simulador' : 'Abrir o simulador (LAX → hotel)'}
        </Text>
      </Pressable>

      <Text style={[styles.title, styles.section]}>Seu perfil</Text>
      <ProfileForm />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  section: { marginTop: spacing.xl * 1.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  rowText: { flex: 1 },
  label: { color: colors.text, fontSize: 15, fontWeight: '700', marginTop: spacing.lg },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  button: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: 12,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  buttonText: { color: colors.text, fontSize: 16, fontWeight: '800' },
});
