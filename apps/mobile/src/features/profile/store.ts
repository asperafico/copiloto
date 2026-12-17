import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

import { DEFAULT_PROFILE, type Profile } from './types';

interface ProfileState {
  profile: Profile;
  update: (patch: Partial<Profile>) => void;
  toggleInterest: (interest: string) => void;
  reset: () => void;
}

/** Local copy of the profile (SPEC §9); the server copy is synced best-effort. */
export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: DEFAULT_PROFILE,
      update: (patch) => set((state) => ({ profile: { ...state.profile, ...patch } })),
      toggleInterest: (interest) =>
        set((state) => {
          const has = state.profile.interests.includes(interest);
          const interests = has
            ? state.profile.interests.filter((i) => i !== interest)
            : [...state.profile.interests, interest];
          return { profile: { ...state.profile, interests } };
        }),
      reset: () => set({ profile: DEFAULT_PROFILE }),
    }),
    {
      name: 'profile',
      storage: createJSONStorage(() => zustandStorage),
      merge: (persisted, current) => ({
        ...current,
        profile: {
          ...DEFAULT_PROFILE,
          ...(persisted as Partial<ProfileState> | undefined)?.profile,
        },
      }),
    },
  ),
);

export const useProfile = (): Profile => useProfileStore((state) => state.profile);
