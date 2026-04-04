import { create } from 'zustand';
import { Platform } from 'react-native';
import { api } from '../services/api';

const OBS_DATE_KEY = 'anima_obs_date';
const OBS_STREAK_KEY = 'anima_streak';

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  try {
    const SecureStore = await import('expo-secure-store');
    return SecureStore.getItemAsync(key);
  } catch { return null; }
}

async function secureSet(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try { localStorage.setItem(key, value); } catch {}
    return;
  }
  try {
    const SecureStore = await import('expo-secure-store');
    await SecureStore.setItemAsync(key, value);
  } catch {}
}

interface ObservationState {
  todaySentence: string | null;
  streakDays: number;
  screenVisible: boolean;
  pendingTellMore: boolean;

  loadToday: () => Promise<void>;
  dismiss: (tellMore: boolean) => void;
  clearTellMore: () => void;
}

export const useObservationStore = create<ObservationState>((set) => ({
  todaySentence: null,
  streakDays: 0,
  screenVisible: false,
  pendingTellMore: false,

  loadToday: async () => {
    const today = new Date().toISOString().split('T')[0]!;
    const lastShown = await secureGet(OBS_DATE_KEY);
    const streak = parseInt(await secureGet(OBS_STREAK_KEY) ?? '0', 10);

    if (lastShown === today) {
      // Already shown today — silently load for persistent line
      try {
        const data = await api.observation.getToday();
        if (data?.sentence) set({ todaySentence: data.sentence, streakDays: streak });
      } catch {}
      return;
    }

    try {
      const data = await api.observation.generate();
      if (data?.sentence) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]!;
        const newStreak = lastShown === yesterday ? streak + 1 : 1;
        await secureSet(OBS_STREAK_KEY, String(newStreak));
        set({ todaySentence: data.sentence, streakDays: newStreak, screenVisible: true });
      }
    } catch {
      // Never block app startup
    }
  },

  dismiss: (tellMore: boolean) => {
    const today = new Date().toISOString().split('T')[0]!;
    secureSet(OBS_DATE_KEY, today);
    set({ screenVisible: false, pendingTellMore: tellMore });
  },

  clearTellMore: () => set({ pendingTellMore: false }),
}));
