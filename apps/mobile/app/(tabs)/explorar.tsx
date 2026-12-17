import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { isOpenNow, MEALS } from '@/features/meals/meals';
import { PlaceRow } from '@/features/places/PlaceRow';
import { PlacesStatusNotice } from '@/features/places/PlacesStatusNotice';
import { usePlacesStore } from '@/features/places/store';
import { GROUPS, groupOf, type Group } from '@/features/places/types';
import { useRanking } from '@/features/ranking/useRanking';
import { colors, spacing } from '@/theme';

const FILTERS: readonly (readonly [Group | 'todos', string])[] = [
  ['todos', 'Tudo'],
  ...(Object.entries(GROUPS) as [Group, string][]),
];

export default function ExploreScreen() {
  const status = usePlacesStore((s) => s.status);
  const ranking = useRanking();
  const filter = usePlacesStore((s) => s.filter);
  const setFilter = usePlacesStore((s) => s.setFilter);
  const select = usePlacesStore((s) => s.select);

  const list = ranking.rank((p) => filter === 'todos' || groupOf(p) === filter, 60);

  return (
    <View style={styles.root}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filters}
        contentContainerStyle={styles.filtersContent}
      >
        {FILTERS.map(([key, label]) => (
          <Pressable
            key={key}
            style={[styles.filter, filter === key && styles.filterOn]}
            onPress={() => setFilter(key)}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === key }}
          >
            <Text style={styles.filterText}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <FlatList
        data={list}
        keyExtractor={(item) => item.place.id}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => (
          <PlaceRow
            item={item}
            meal={ranking.meal}
            hasPosition={ranking.position !== null}
            closedNow={isOpenNow(item.place.hours, ranking.now) === false}
            onPress={() => select(item.place.id)}
          />
        )}
        ListEmptyComponent={
          status === 'ready' ? (
            <Text style={styles.empty}>Nenhum lugar nesta categoria por perto.</Text>
          ) : (
            <PlacesStatusNotice status={status} />
          )
        }
        ListFooterComponent={
          list.length ? (
            <Text style={styles.footer}>
              Ordenado pelo seu perfil, pelo horário ({MEALS[ranking.meal].label}) e pela distância.
            </Text>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.panel },
  filters: { flexGrow: 0 },
  filtersContent: { padding: spacing.md, gap: spacing.sm },
  filter: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: colors.card,
  },
  filterOn: { backgroundColor: colors.accent },
  filterText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl * 2 },
  empty: { color: colors.muted, textAlign: 'center', padding: spacing.lg },
  footer: { color: colors.muted, fontSize: 12, textAlign: 'center', padding: spacing.md },
});
