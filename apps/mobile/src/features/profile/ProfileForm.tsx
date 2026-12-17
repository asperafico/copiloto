import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { useProfileStore } from './store';
import {
  AGE_OPTIONS,
  BUDGET_OPTIONS,
  DIET_OPTIONS,
  INTEREST_OPTIONS,
  WITH_OPTIONS,
  type Consents,
} from './types';

export function Chips<T extends string | number>({
  options,
  isSelected,
  onPress,
}: {
  options: readonly (readonly [T, string])[];
  isSelected: (value: T) => boolean;
  onPress: (value: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map(([value, label]) => {
        const selected = isSelected(value);
        return (
          <Pressable
            key={String(value)}
            style={[styles.chip, selected && styles.chipOn]}
            onPress={() => onPress(value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <Text style={styles.chipText}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const CONSENTS: readonly (readonly [keyof Consents, string, string])[] = [
  ['location', 'Usar minha localização', 'Para mostrar o que há perto de você'],
  [
    'backgroundLocation',
    'Localização em segundo plano',
    'Para avisar com a tela apagada (usado a partir da narração por voz)',
  ],
  ['learnUsage', 'Aprender com meu uso', 'Aceites, recusas e avaliações ajustam as sugestões'],
  ['learnRoutine', 'Aprender minha rotina', 'Detecta onde você costuma parar; fica no aparelho'],
  ['voice', 'Narração por voz', 'Desligue para receber só em texto'],
];

/** Profile questions and consents (SPEC §1.1), shared by onboarding and Ajustes. */
export function ProfileForm() {
  const profile = useProfileStore((s) => s.profile);
  const update = useProfileStore((s) => s.update);
  const toggleInterest = useProfileStore((s) => s.toggleInterest);

  return (
    <View>
      <Text style={styles.label}>Faixa etária</Text>
      <Chips
        options={AGE_OPTIONS}
        isSelected={(v) => profile.ageBand === v}
        onPress={(ageBand) => update({ ageBand })}
      />
      <Text style={styles.label}>Viajando com</Text>
      <Chips
        options={WITH_OPTIONS}
        isSelected={(v) => profile.travelWith === v}
        onPress={(travelWith) => update({ travelWith })}
      />
      <Text style={styles.label}>Interesses</Text>
      <Chips
        options={INTEREST_OPTIONS}
        isSelected={(v) => profile.interests.includes(v)}
        onPress={toggleInterest}
      />
      <Text style={styles.label}>Orçamento para comer</Text>
      <Chips
        options={BUDGET_OPTIONS}
        isSelected={(v) => profile.budget === v}
        onPress={(budget) => update({ budget })}
      />
      <Text style={styles.label}>Restrição alimentar</Text>
      <Chips
        options={DIET_OPTIONS}
        isSelected={(v) => profile.diet === v}
        onPress={(diet) => update({ diet })}
      />
      <Text style={styles.label}>Suas autorizações</Text>
      {CONSENTS.map(([key, title, sub]) => (
        <View key={key} style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{title}</Text>
            <Text style={styles.switchSub}>{sub}</Text>
          </View>
          <Switch
            value={profile.consents[key]}
            onValueChange={(value) => update({ consents: { ...profile.consents, [key]: value } })}
            accessibilityLabel={title}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  switchText: { flex: 1 },
  switchTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  switchSub: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
