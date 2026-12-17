import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { dayPart, isSuggestable, MEALS } from '@/features/meals/meals';
import { SIDE_BADGE } from '@/features/narration/narration';
import { useNarrationStore } from '@/features/narration/store';
import { PlaceRow } from '@/features/places/PlaceRow';
import { PlacesStatusNotice } from '@/features/places/PlacesStatusNotice';
import { usePlacesStore } from '@/features/places/store';
import { groupOf } from '@/features/places/types';
import type { Ranked } from '@/features/ranking/score';
import { useRanking } from '@/features/ranking/useRanking';
import { colors, spacing } from '@/theme';

export default function NowScreen() {
  const status = usePlacesStore((s) => s.status);
  const ranking = useRanking();
  const select = usePlacesStore((s) => s.select);
  const log = useNarrationStore((s) => s.log);
  const { meal, hour, now } = ranking;
  const info = MEALS[meal];

  const food = ranking.mealTop3();
  const sights = ranking.rank(
    (p) => ['museus', 'atracoes', 'natureza'].includes(groupOf(p)) && isSuggestable(p, now),
    4,
  );
  const hotels = ranking.rank((p) => p.cat === 'hotel', 2);

  const rows = (items: Ranked[]) =>
    items.map((item) => (
      <PlaceRow
        key={item.place.id}
        item={item}
        meal={meal}
        hasPosition={ranking.position !== null}
        onPress={() => select(item.place.id)}
      />
    ));

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.context}>
        <Text style={styles.contextTitle}>
          {info.emoji} {dayPart(hour)} · hora do {info.label}
        </Text>
        <Text style={styles.muted}>{ranking.places.length} lugares mapeados</Text>
      </View>
      <PlacesStatusNotice status={status} />
      {status === 'ready' ? (
        <>
          <Text style={styles.heading}>
            {info.emoji} Para o {info.label} agora
          </Text>
          {food.length ? (
            rows(food)
          ) : (
            <Text style={styles.empty}>
              Nenhum lugar de comida aberto para este horário por perto.
            </Text>
          )}
          <Text style={styles.heading}>⭐ Atrações e museus</Text>
          {sights.length ? rows(sights) : <Text style={styles.empty}>Nada por perto ainda.</Text>}
          {hotels.length ? (
            <>
              <Text style={styles.heading}>🏨 Hotéis</Text>
              {rows(hotels)}
            </>
          ) : null}
          {log.length ? (
            <>
              <Text style={styles.heading}>🗣️ Narrações recentes</Text>
              {log.slice(0, 8).map((entry, i) => (
                <Text key={`${entry.time}-${entry.name}-${i}`} style={styles.logRow}>
                  {entry.time} · {entry.name} · {SIDE_BADGE[entry.side]}
                </Text>
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.panel },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  context: { backgroundColor: colors.card, borderRadius: 14, padding: spacing.md },
  contextTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 13, marginTop: 2 },
  heading: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  logRow: { color: colors.muted, fontSize: 14, paddingVertical: 4 },
  empty: { color: colors.muted, fontSize: 14, paddingVertical: spacing.sm },
});
