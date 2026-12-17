import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileForm } from '@/features/profile/ProfileForm';
import { useProfileStore } from '@/features/profile/store';
import { syncProfile } from '@/features/profile/sync';
import { colors, spacing } from '@/theme';

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const update = useProfileStore((s) => s.update);

  const finish = () => {
    update({ onboarded: true });
    syncProfile(useProfileStore.getState().profile).catch((error: unknown) => {
      console.warn('Perfil salvo só no aparelho por enquanto', error);
    });
    router.replace('/');
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.xl,
      }}
    >
      <Text style={styles.title}>Bem-vindo ao Copiloto 🧭</Text>
      <Text style={styles.intro}>
        Seu guia de viagem pessoal: mostra o que há perto de você e sugere onde comer conforme o
        horário. Ele só sugere — nada acontece sem você aprovar.
      </Text>
      <ProfileForm />
      <Pressable style={styles.button} onPress={finish} accessibilityRole="button">
        <Text style={styles.buttonText}>Começar</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 24, fontWeight: '800' },
  intro: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: spacing.sm },
  button: {
    marginTop: spacing.xl,
    minHeight: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
