import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { ProfileForm } from '@/features/profile/ProfileForm';
import { useProfileStore } from '@/features/profile/store';
import { syncProfile } from '@/features/profile/sync';
import { colors, spacing } from '@/theme';

export default function SettingsScreen() {
  // Save to the server when leaving the screen; the local copy updates instantly.
  useEffect(
    () => () => {
      syncProfile(useProfileStore.getState().profile).catch(() => {});
    },
    [],
  );

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Seu perfil</Text>
      <ProfileForm />
      <Text style={styles.note}>
        Avisos por categoria, raio dos avisos e voz entram junto com a narração (Fase 2). O Copiloto
        sempre pede confirmação antes de navegar.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: spacing.xl },
});
