import { create } from 'zustand';
import { api } from '../services/api';

type Tone = 'gentle' | 'direct' | 'no_bs';

interface PreferencesState {
  tone: Tone;
  isLoading: boolean;
  loadTone: () => Promise<void>;
  setTone: (tone: Tone) => Promise<void>;
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  tone: 'gentle',
  isLoading: false,

  loadTone: async () => {
    set({ isLoading: true });
    try {
      const profile = await api.profile.get();
      if (profile?.tone) {
        set({ tone: profile.tone as Tone });
      }
    } catch (error) {
      console.error('Failed to load tone preference:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setTone: async (tone: Tone) => {
    set({ tone });
    try {
      await api.profile.updatePreferences({ tone });
    } catch (error) {
      console.error('Failed to save tone preference:', error);
    }
  },
}));
