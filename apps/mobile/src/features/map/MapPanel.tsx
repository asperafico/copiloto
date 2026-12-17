import Mapbox from '@rnmapbox/maps';
import { Link } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MEALS, type MealKey } from '@/features/meals/meals';
import { usePlacesStore } from '@/features/places/store';
import { CATS, isFoodPlace, type Place } from '@/features/places/types';
import { env } from '@/lib/env';
import { colors, spacing } from '@/theme';

import { useLocationStore } from './locationStore';

if (env.mapboxToken) void Mapbox.setAccessToken(env.mapboxToken);

interface Props {
  places: readonly Place[];
  meal: MealKey;
  /** Extra bottom padding (px) so the car stays visible above an open card. */
  bottomInset?: number;
}

/** Map that follows the car, with one coloured pin per place. */
export function MapPanel({ places, meal, bottomInset = 0 }: Props) {
  const insets = useSafeAreaInsets();
  const camera = useRef<Mapbox.Camera>(null);
  const [follow, setFollow] = useState(true);
  const permission = useLocationStore((s) => s.permission);
  const speed = useLocationStore((s) => s.speed);
  const hasFix = useLocationStore((s) => s.position !== null);
  const selectedId = usePlacesStore((s) => s.selectedId);
  const select = usePlacesStore((s) => s.select);
  // While a place is open the camera stays on it; following resumes when the card closes.
  const following = follow && !selectedId && permission === 'granted';

  const shape = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: places.map((place) => ({
        type: 'Feature' as const,
        id: place.id,
        geometry: { type: 'Point' as const, coordinates: [place.lon, place.lat] },
        properties: {
          id: place.id,
          color: CATS[place.cat].color,
          // Food that does not serve the current meal is dimmed, as in the prototype.
          dim: isFoodPlace(place) && !place.meals.includes(meal),
        },
      })),
    }),
    [places, meal],
  );

  useEffect(() => {
    if (!selectedId) return;
    const place = places.find((p) => p.id === selectedId);
    if (!place) return;
    camera.current?.setCamera({
      centerCoordinate: [place.lon, place.lat],
      zoomLevel: 16,
      animationDuration: 600,
    });
  }, [selectedId, places]);

  if (!env.mapboxToken) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.notice}>
          Falta o token público do Mapbox (EXPO_PUBLIC_MAPBOX_TOKEN) no arquivo .env.
        </Text>
      </View>
    );
  }

  const info = MEALS[meal];
  return (
    <View style={styles.container}>
      <Mapbox.MapView
        style={StyleSheet.absoluteFill}
        styleURL={Mapbox.StyleURL.Dark}
        scaleBarEnabled={false}
        logoEnabled
        attributionEnabled
        compassEnabled={false}
        onTouchStart={() => setFollow(false)}
      >
        <Mapbox.Camera
          ref={camera}
          defaultSettings={{ zoomLevel: 2, centerCoordinate: [-47.9, -15.8] }}
          followUserLocation={following}
          followUserMode={Mapbox.UserTrackingMode.FollowWithCourse}
          followZoomLevel={15.5}
          // Keeps the car in the upper third so the road ahead and the card fit.
          followPadding={{ paddingTop: insets.top + 40, paddingBottom: 120 + bottomInset }}
        />
        {permission === 'granted' ? (
          <Mapbox.LocationPuck puckBearingEnabled puckBearing="course" />
        ) : null}
        <Mapbox.ShapeSource
          id="places"
          shape={shape}
          hitbox={{ width: 28, height: 28 }}
          onPress={(event) => {
            const id: unknown = event.features[0]?.properties?.id;
            if (typeof id === 'string') select(id);
          }}
        >
          <Mapbox.CircleLayer
            id="place-pins"
            style={{
              circleColor: ['get', 'color'],
              circleRadius: 7,
              circleStrokeColor: '#ffffff',
              circleStrokeWidth: 1.5,
              circleOpacity: ['case', ['get', 'dim'], 0.35, 1],
              circleStrokeOpacity: ['case', ['get', 'dim'], 0.35, 1],
            }}
          />
        </Mapbox.ShapeSource>
      </Mapbox.MapView>

      <View style={[styles.header, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <View style={styles.chips} pointerEvents="none">
          <Text style={styles.chip}>
            {info.emoji} {info.short}
          </Text>
          {speed > 2 ? <Text style={styles.chip}>🚗 {Math.round(speed * 3.6)} km/h</Text> : null}
          {permission === 'denied' ? <Text style={styles.chip}>📍 GPS desligado</Text> : null}
          {permission === 'granted' && !hasFix ? (
            <Text style={styles.chip}>📍 Aguardando GPS…</Text>
          ) : null}
        </View>
        <Link href="/ajustes" asChild>
          <Pressable
            style={styles.round}
            accessibilityRole="button"
            accessibilityLabel="Ajustes"
            hitSlop={8}
          >
            <Text style={styles.roundText}>⚙️</Text>
          </Pressable>
        </Link>
      </View>

      <Pressable
        style={[styles.round, styles.recenter, following && styles.roundActive]}
        onPress={() => {
          select(null);
          setFollow(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Centralizar no carro"
      >
        <Text style={styles.roundText}>◎</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 45, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  notice: { color: colors.muted, textAlign: 'center', lineHeight: 20 },
  header: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, flex: 1 },
  chip: {
    color: colors.text,
    backgroundColor: 'rgba(11,18,32,0.85)',
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,18,32,0.9)',
  },
  roundActive: { borderWidth: 2, borderColor: colors.accent },
  roundText: { color: colors.text, fontSize: 20 },
  recenter: { position: 'absolute', right: spacing.md, bottom: spacing.md },
});
