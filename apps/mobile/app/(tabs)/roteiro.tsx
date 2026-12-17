import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { placeSubtitle } from '@/features/places/format';
import { PlacePhoto } from '@/features/places/PlacePhoto';
import { usePlacesStore } from '@/features/places/store';
import { useTripStore } from '@/features/trip/store';
import { colors, spacing } from '@/theme';

/** Places the user approved with "+ Roteiro". Nothing gets here on its own. */
export default function TripScreen() {
  const items = useTripStore((s) => s.items);
  const remove = useTripStore((s) => s.remove);
  const known = usePlacesStore((s) => s.places);
  const select = usePlacesStore((s) => s.select);

  if (items.length === 0) {
    return (
      <EmptyState
        emoji="🗺️"
        title="Roteiro"
        message="Vazio. Só entram aqui os lugares que você aprovar."
      />
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(place) => place.id}
      renderItem={({ item: place, index }) => (
        <Pressable
          style={styles.card}
          accessibilityRole="button"
          accessibilityLabel={`Ver ${place.name}`}
          onPress={() => {
            if (known.some((p) => p.id === place.id)) select(place.id);
          }}
        >
          <Text style={styles.order}>{index + 1}</Text>
          <PlacePhoto place={place} width={160} style={styles.thumb} emojiSize={24} />
          <View style={styles.body}>
            <Text style={styles.name} numberOfLines={1}>
              {place.name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {placeSubtitle(place, null)}
            </Text>
          </View>
          <Pressable
            style={styles.remove}
            onPress={() => remove(place.id)}
            accessibilityRole="button"
            accessibilityLabel={`Tirar ${place.name} do roteiro`}
            hitSlop={8}
          >
            <Text style={styles.removeText}>Tirar</Text>
          </Pressable>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.panel },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  order: { color: colors.muted, fontSize: 15, fontWeight: '800', width: 20, textAlign: 'center' },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  body: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  remove: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.border,
    borderRadius: 10,
  },
  removeText: { color: colors.text, fontWeight: '700' },
});
