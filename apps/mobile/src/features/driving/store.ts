import { create } from 'zustand';

interface DrivingState {
  /** Driving mode: full-screen map, large buttons, microphone and screen kept awake. */
  driving: boolean;
  setDriving: (driving: boolean) => void;
}

export const useDrivingStore = create<DrivingState>()((set) => ({
  driving: false,
  setDriving: (driving) => set({ driving }),
}));
