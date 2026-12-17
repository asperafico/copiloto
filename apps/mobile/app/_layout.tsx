import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import '@/features/map/backgroundTask';
import { startNarrationEngine } from '@/features/narration/engine';
import { useProfileStore } from '@/features/profile/store';
import { startSession } from '@/lib/session';
import { colors } from '@/theme';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const onboarded = useProfileStore((s) => s.profile.onboarded);
  const pathname = usePathname();

  useEffect(() => startSession(), []);
  useEffect(() => startNarrationEngine(), []);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes', presentation: 'modal' }} />
      </Stack>
      {!onboarded && pathname !== '/onboarding' ? <Redirect href="/onboarding" /> : null}
    </QueryClientProvider>
  );
}
