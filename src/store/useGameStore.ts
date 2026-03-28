import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Difficulty = 'easy' | 'medium' | 'hard';

interface GameState {
  highestLevel: number;
  highScore: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  difficulty: Difficulty;
  setHighestLevel: (level: number) => void;
  setHighScore: (score: number) => void;
  toggleSound: () => void;
  toggleVibration: () => void;
  setDifficulty: (difficulty: Difficulty) => void;
  resetData: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
      highestLevel: 1,
      highScore: 0,
      soundEnabled: true,
      vibrationEnabled: true,
      difficulty: 'medium',
      setHighestLevel: (level) => set({ highestLevel: level }),
      setHighScore: (score) => set({ highScore: score }),
      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      toggleVibration: () => set((state) => ({ vibrationEnabled: !state.vibrationEnabled })),
      setDifficulty: (difficulty) => set({ difficulty }),
      resetData: () => set({ highestLevel: 1, highScore: 0, soundEnabled: true, vibrationEnabled: true, difficulty: 'medium' }),
    }),
    {
      name: 'wooden-block-storage',
    }
  )
);
