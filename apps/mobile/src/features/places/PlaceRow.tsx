import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MEALS, type MealKey } from '@/features/meals/meals';
import type { Ranked } from '@/features/ranking/score';
import { colors, spacing } from '@/theme';

import { placeSubtitle } from './format';
import { PlacePhoto } from './PlacePhoto';
import { isFoodPlace } from './types';

interface Props {
  item: Ranked;
  meal: MealKey;
  hasPosition: boolean;
  closedNow?: boolean;
  onPress: () => void;
}

export function PlaceRow({ item, meal, hasPosition, closedNow, onPress }: Props) {
  const { place } = item;
  const servesNow = isFoodPlace(place) && place.meals.includes(meal);
  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver ${place.name}`}
    >
      <PlacePhoto place={place} width={160} style={styles.thumb} emojiSize={24} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {servesNow ? `${MEALS[meal].short} · ` : ''}
          {placeSubtitle(place, hasPosition ? item.distance : null)}
        </Text>
        {closedNow ? <Text style={styles.closed}>Fechado agora</Text> : null}
      </View>
      <Text style={styles.action}>Ver</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  body: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  closed: { color: colors.warn, fontSize: 12, marginTop: 2 },
  action: {
    color: colors.text,
    fontWeight: '700',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
});
