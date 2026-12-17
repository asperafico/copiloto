import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { colors, spacing } from '@/theme';

import { DEMO_HOURS } from './demoData';
import { resetSimulator, setSimulatorHour, stopSimulator, togglePlay } from './runner';
import { useSimulatorStore } from './store';

const SPEEDS = [1, 5, 10, 25] as const;

/** Controls of the demo trip: play/pause, restart, speed and time of day. */
export function SimulatorBar() {
  const playing = useSimulatorStore((s) => s.playing);
  const arrived = useSimulatorStore((s) => s.arrived);
  const started = useSimulatorStore((s) => s.travelled > 0);
  const multiplier = useSimulatorStore((s) => s.multiplier);
  const patch = useSimulatorStore((s) => s.patch);

  const playLabel = arrived
    ? '↺ Repetir'
    : playing
      ? '⏸ Pausar'
      : started
        ? '▶ Continuar'
        : '▶ Iniciar';
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bar}
      contentContainerStyle={styles.content}
    >
      <Chip label={playLabel} accent onPress={togglePlay} />
      <Chip label="↺" accessibilityLabel="Recomeçar" onPress={resetSimulator} />
      {SPEEDS.map((speed) => (
        <Chip
          key={speed}
          label={`${speed}×`}
          selected={multiplier === speed}
          onPress={() => patch({ multiplier: speed })}
        />
      ))}
      {DEMO_HOURS.map(([hour, label]) => (
        <Chip key={hour} label={label} onPress={() => setSimulatorHour(hour)} />
      ))}
      <Chip label="✕ Sair" onPress={stopSimulator} />
    </ScrollView>
  );
}

function Chip({
  label,
  onPress,
  accent,
  selected,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  accent?: boolean;
  selected?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      style={[styles.chip, accent && styles.accent, selected && styles.selected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexGrow: 0, backgroundColor: colors.bg },
  content: { padding: spacing.sm, gap: spacing.sm },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.card,
  },
  accent: { backgroundColor: colors.accent },
  selected: { borderWidth: 2, borderColor: colors.accent },
  text: { color: colors.text, fontSize: 14, fontWeight: '700' },
});
