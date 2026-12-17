import type { ConfigContext, ExpoConfig } from 'expo/config';

// Only public values belong here. Secret keys (Google Places, Anthropic) live
// exclusively in Supabase Edge Function secrets.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Copiloto de Viagem',
  slug: 'copiloto-viagem',
  scheme: 'copiloto',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.copilotoviagem.app',
  },
  android: {
    package: 'com.copilotoviagem.app',
    adaptiveIcon: {
      backgroundColor: '#0b1220',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  plugins: [
    'expo-router',
    '@rnmapbox/maps',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'O Copiloto usa a sua localização para mostrar restaurantes, atrações e hotéis perto de você.',
      },
    ],
  ],
  experiments: { typedRoutes: true },
});
