import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/theme';

interface Props {
  emoji: string;
  title: string;
  message: string;
}

export function EmptyState({ emoji, title, message }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.panel,
  },
  emoji: { fontSize: 40, marginBottom: spacing.sm },
  title: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: spacing.xs },
  message: { color: colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
