import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDrivingStore } from '@/features/driving/store';
import { isDrivingSpeed, useLocationStore } from '@/features/map/locationStore';
import { isOpenNow, mealIntro, MEALS } from '@/features/meals/meals';
import { useMealPromptStore } from '@/features/meals/promptStore';
import { dismissCard, saveToTrip } from '@/features/narration/actions';
import { SIDE_BADGE } from '@/features/narration/narration';
import { useNarrationStore } from '@/features/narration/store';
import { useProfileStore } from '@/features/profile/store';
import type { Ranked } from '@/features/ranking/score';
import type { RankingContext } from '@/features/ranking/useRanking';
import { useTripStore } from '@/features/trip/store';
import { dist } from '@/lib/geo';
import { colors, spacing } from '@/theme';

import { placeSubtitle } from './format';
import { PlacePhoto } from './PlacePhoto';
import { usePlacesStore } from './store';
import { CATS, type Place } from './types';

interface Props {
  ranking: RankingContext;
}

/**
 * Bottom card: details of the selected place, or the meal card (SPEC §3).
 * Above 10 km/h it switches to large buttons with no long text.
 * It only suggests; navigation needs an explicit confirmation (Phase 3).
 */
export function SuggestionCard({ ranking }: Props) {
  const insets = useSafeAreaInsets();
  const fast = useLocationStore((s) => isDrivingSpeed(s.speed));
  const drivingMode = useDrivingStore((s) => s.driving);
  const driving = fast || drivingMode;
  const selectedId = usePlacesStore((s) => s.selectedId);
  const select = usePlacesStore((s) => s.select);
  const openMeal = useMealPromptStore((s) => s.open);
  const closeMeal = useMealPromptStore((s) => s.close);
  const updateProfile = useProfileStore((s) => s.update);
  const alertGroups = useProfileStore((s) => s.profile.alertGroups);

  const selected = selectedId ? ranking.places.find((p) => p.id === selectedId) : undefined;
  const containerStyle = [styles.container, { paddingBottom: insets.bottom + spacing.md }];

  if (selected) {
    return (
      <View style={containerStyle}>
        <PlaceDetail place={selected} ranking={ranking} driving={driving} onClose={dismissCard} />
      </View>
    );
  }

  if (openMeal) {
    const options = ranking.mealTop3();
    if (options.length === 0) return null;
    const info = MEALS[openMeal];
    return (
      <View style={containerStyle}>
        <Text style={styles.title}>
          {info.emoji} Hora do {info.label}
        </Text>
        {driving ? null : (
          <Text style={styles.sub}>
            {mealIntro(openMeal, ranking.hour)} Sugestões para o seu perfil · você decide.
          </Text>
        )}
        <View style={styles.options}>
          {options.map((item) => (
            <MealOption
              key={item.place.id}
              item={item}
              driving={driving}
              hasPosition={ranking.position !== null}
              onPress={() => {
                closeMeal();
                select(item.place.id);
              }}
            />
          ))}
        </View>
        <View style={styles.buttons}>
          <BigButton label="Agora não" driving={driving} onPress={dismissCard} />
          {driving ? null : (
            <BigButton
              label="Não sugerir comida"
              ghost
              driving={false}
              onPress={() => {
                updateProfile({ alertGroups: alertGroups.filter((g) => g !== 'comer') });
                closeMeal();
              }}
            />
          )}
        </View>
      </View>
    );
  }

  return null;
}

function PlaceDetail({
  place,
  ranking,
  driving,
  onClose,
}: {
  place: Place;
  ranking: RankingContext;
  driving: boolean;
  onClose: () => void;
}) {
  const cat = CATS[place.cat];
  const distance = ranking.position ? dist(ranking.position, [place.lat, place.lon]) : null;
  const closed = isOpenNow(place.hours, ranking.now) === false;
  const narration = useNarrationStore((s) => (s.current?.placeId === place.id ? s.current : null));
  const saved = useTripStore((s) => s.items.some((item) => item.id === place.id));
  return (
    <>
      {narration ? <Text style={styles.badge}>{SIDE_BADGE[narration.side]}</Text> : null}
      {driving ? null : <PlacePhoto place={place} style={styles.hero} emojiSize={48} />}
      <Text style={styles.title} numberOfLines={2}>
        {cat.emoji} {place.name}
      </Text>
      <Text style={styles.sub}>
        {placeSubtitle(place, distance)}
        {place.rating ? ` · ★ ${place.rating.toFixed(1).replace('.', ',')}` : ''}
      </Text>
      {closed ? <Text style={styles.closed}>Fechado agora</Text> : null}
      {!driving && (narration?.text ?? place.desc) ? (
        <Text style={styles.desc} numberOfLines={5}>
          {narration?.text ?? place.desc}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <BigButton label="Agora não" driving={driving} onPress={onClose} />
        <BigButton
          label={saved ? '✓ No roteiro' : '+ Roteiro'}
          primary={!saved}
          driving={driving}
          onPress={() => {
            saveToTrip(place);
            onClose();
          }}
        />
      </View>
    </>
  );
}

function MealOption({
  item,
  driving,
  hasPosition,
  onPress,
}: {
  item: Ranked;
  driving: boolean;
  hasPosition: boolean;
  onPress: () => void;
}) {
  const { place } = item;
  return (
    <Pressable
      style={[styles.option, driving && styles.optionDriving]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver ${place.name}`}
    >
      {driving ? null : <PlacePhoto place={place} width={160} style={styles.optionThumb} />}
      <View style={styles.optionBody}>
        <Text style={[styles.optionName, driving && styles.optionNameDriving]} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {placeSubtitle(place, hasPosition ? item.distance : null)}
        </Text>
      </View>
    </Pressable>
  );
}

function BigButton({
  label,
  onPress,
  driving,
  ghost,
  primary,
}: {
  label: string;
  onPress: () => void;
  driving: boolean;
  ghost?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      style={[
        styles.button,
        driving && styles.buttonDriving,
        ghost && styles.buttonGhost,
        primary && styles.buttonPrimary,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Text style={[styles.buttonText, driving && styles.buttonTextDriving]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  hero: { height: 150, borderRadius: 14, marginBottom: spacing.md },
  title: { color: colors.text, fontSize: 19, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 14, marginTop: 2 },
  closed: { color: colors.warn, fontSize: 13, marginTop: 4, fontWeight: '600' },
  desc: { color: colors.text, fontSize: 14, lineHeight: 20, marginTop: spacing.sm },
  options: { marginTop: spacing.md, gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.panel,
    borderRadius: 14,
    padding: spacing.sm,
  },
  optionDriving: { minHeight: 68, paddingHorizontal: spacing.lg },
  optionThumb: { width: 56, height: 56, borderRadius: 10 },
  optionBody: { flex: 1, minWidth: 0 },
  optionName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  optionNameDriving: { fontSize: 20 },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  button: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
  },
  buttonDriving: { minHeight: 68 },
  buttonPrimary: { backgroundColor: colors.accent },
  badge: {
    alignSelf: 'flex-start',
    color: colors.text,
    backgroundColor: colors.accent,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  buttonGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  buttonTextDriving: { fontSize: 20 },
});
