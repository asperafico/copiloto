import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { storage } from '@/lib/storage';

import { DEFAULT_PROFILE, type Profile } from './types';

const mmkvStorage: StateStorage = {
  getItem: (name) => storage.getString(name) ?? null,
  setItem: (name, value) => storage.set(name, value),
  removeItem: (name) => {
    storage.remove(name);
  },
};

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
      storage: createJSONStorage(() => mmkvStorage),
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
