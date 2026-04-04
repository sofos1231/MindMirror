import { create } from 'zustand';
import { I18nManager } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import i18n from '../i18n';
import { api } from '../services/api';

const RTL_LANGUAGES = ['he', 'ar'];
const STORAGE_KEY = 'mindmirror_language';

interface LanguageState {
  language: string;
  isRTL: boolean;
  setLanguage: (lang: string) => Promise<void>;
  loadLanguage: () => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: i18n.language || 'en',
  isRTL: RTL_LANGUAGES.includes(i18n.language || 'en'),

  setLanguage: async (lang: string) => {
    const isRTL = RTL_LANGUAGES.includes(lang);
    const wasRTL = get().isRTL;

    await i18n.changeLanguage(lang);
    await SecureStore.setItemAsync(STORAGE_KEY, lang);

    set({ language: lang, isRTL });

    if (isRTL !== wasRTL) {
      I18nManager.forceRTL(isRTL);
    }

    // Persist language server-side so scheduled jobs can use it
    api.profile.updatePreferences({ language: lang }).catch(() => {});
  },

  loadLanguage: async () => {
    const saved = await SecureStore.getItemAsync(STORAGE_KEY);
    if (saved) {
      const isRTL = RTL_LANGUAGES.includes(saved);
      await i18n.changeLanguage(saved);
      I18nManager.forceRTL(isRTL);
      set({ language: saved, isRTL });
    }
  },
}));
