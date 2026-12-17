import { ensureSession, supabase } from '@/lib/supabase';

import type { Profile } from './types';

/** Saves the profile to Supabase. The local copy stays the working copy. */
export async function syncProfile(profile: Profile): Promise<void> {
  if (!supabase) return;
  const userId = await ensureSession();
  if (!userId) return;
  const { error } = await supabase.from('profiles').upsert({
    user_id: userId,
    age_band: profile.ageBand,
    travel_with: profile.travelWith,
    interests: profile.interests,
    budget: profile.budget,
    diet: profile.diet,
    consents: profile.consents,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
