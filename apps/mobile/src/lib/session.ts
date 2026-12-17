import { create } from 'zustand';

import { ensureSession, supabase } from './supabase';

interface SessionState {
  accessToken: string | null;
  setAccessToken: (accessToken: string | null) => void;
}

/** Current Supabase access token, needed for authenticated image requests. */
export const useSessionStore = create<SessionState>()((set) => ({
  accessToken: null,
  setAccessToken: (accessToken) => set({ accessToken }),
}));

/** Signs in (anonymously on first launch) and keeps the token in the store. */
export function startSession(): () => void {
  if (!supabase) return () => {};
  const { setAccessToken } = useSessionStore.getState();
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    setAccessToken(session?.access_token ?? null);
  });
  ensureSession().catch((error: unknown) => {
    console.warn('Falha ao iniciar a sessão no Supabase', error);
  });
  return () => data.subscription.unsubscribe();
}
