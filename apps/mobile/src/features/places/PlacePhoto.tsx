import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useSessionStore } from '@/lib/session';

import { photoSource } from './api';
import { CATS, type Place } from './types';

interface Props {
  place: Place;
  width?: number;
  style?: StyleProp<ViewStyle>;
  emojiSize?: number;
}

/** Place photo from the `photos` Edge Function, with a category illustration as fallback. */
export function PlacePhoto({ place, width = 640, style, emojiSize = 28 }: Props) {
  const accessToken = useSessionStore((s) => s.accessToken);
  const [failedId, setFailedId] = useState<string | null>(null);
  const cat = CATS[place.cat];
  const source = failedId === place.id ? null : photoSource(place, accessToken, width);

  return (
    <View style={[styles.box, { backgroundColor: cat.color }, style]}>
      <Text style={{ fontSize: emojiSize }}>{cat.emoji}</Text>
      {source ? (
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          recyclingKey={place.id}
          accessibilityLabel={`Foto de ${place.name}`}
          onError={() => setFailedId(place.id)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
