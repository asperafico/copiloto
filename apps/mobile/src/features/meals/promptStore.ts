import { create } from 'zustand';

import type { MealKey } from './meals';

interface MealPromptState {
  /** Meal period already handled (card shown or deliberately skipped). */
  lastMeal: MealKey | null;
  /** Meal whose card is currently open. */
  open: MealKey | null;
  show: (meal: MealKey) => void;
  skip: (meal: MealKey) => void;
  close: () => void;
}

export const useMealPromptStore = create<MealPromptState>()((set) => ({
  lastMeal: null,
  open: null,
  show: (meal) => set({ lastMeal: meal, open: meal }),
  skip: (meal) => set({ lastMeal: meal }),
  close: () => set({ open: null }),
}));
