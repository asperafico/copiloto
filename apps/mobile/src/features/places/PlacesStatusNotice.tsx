import { StyleSheet, Text } from 'react-native';

import { useLocationStore } from '@/features/map/locationStore';
import { colors, spacing } from '@/theme';

import type { PlacesStatus } from './store';

const MESSAGES: Record<Exclude<PlacesStatus, 'ready'>, string> = {
  unconfigured:
    'Falta configurar o Supabase: preencha EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY no arquivo .env.',
  'waiting-location': 'Aguardando a sua localização…',
  loading: 'Buscando lugares perto de você…',
  error:
    'Não consegui carregar os lugares agora. Verifique a internet e tente de novo em instantes.',
};

/** Explains why the lists are empty (no config, no GPS, loading or error). */
export function PlacesStatusNotice({ status }: { status: PlacesStatus }) {
  const permission = useLocationStore((s) => s.permission);
  if (status === 'ready') return null;
  const message =
    status === 'waiting-location' && permission === 'denied'
      ? 'A localização está desligada. Ative a permissão de localização do app nos ajustes do celular.'
      : MESSAGES[status];
  return <Text style={styles.notice}>{message}</Text>;
}

const styles = StyleSheet.create({
  notice: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    padding: spacing.lg,
  },
});
