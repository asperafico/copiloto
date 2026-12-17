import { create } from 'zustand';

import type { MealKey } from './meals';

interface MealPromptState {
  /** Meal period already handled (card shown or deliberately skipped). */
  lastMeal: MealKey | null;
  /** Meal whose card is currently open. */
  open: MealKey | null;
  openedAt: number;
  show: (meal: MealKey) => void;
  skip: (meal: MealKey) => void;
  close: () => void;
  /** Forget the handled period (e.g. when the simulator clock changes). */
  reset: () => void;
}

export const useMealPromptStore = create<MealPromptState>()((set) => ({
  lastMeal: null,
  open: null,
  openedAt: 0,
  show: (meal) => set({ lastMeal: meal, open: meal, openedAt: Date.now() }),
  skip: (meal) => set({ lastMeal: meal }),
  close: () => set({ open: null }),
  reset: () => set({ lastMeal: null, open: null }),
}));
