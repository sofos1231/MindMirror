import { create } from 'zustand';
import { Platform } from 'react-native';

const BIOMETRIC_KEY = 'anima_biometric_enabled';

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

interface BiometricState {
  enabled: boolean;
  locked: boolean;
  isLoaded: boolean;

  load: () => Promise<void>;
  setEnabled: (val: boolean) => Promise<void>;
  lock: () => void;
  unlock: () => void;
  authenticate: () => Promise<boolean>;
}

export const useBiometricStore = create<BiometricState>((set, get) => ({
  enabled: false,
  locked: false,
  isLoaded: false,

  load: async () => {
    const val = await secureGet(BIOMETRIC_KEY);
    set({ enabled: val === 'true', isLoaded: true });
  },

  setEnabled: async (val: boolean) => {
    set({ enabled: val });
    await secureSet(BIOMETRIC_KEY, val ? 'true' : 'false');
    // If disabling, make sure we unlock
    if (!val) set({ locked: false });
  },

  lock: () => {
    if (get().enabled) set({ locked: true });
  },

  unlock: () => set({ locked: false }),

  authenticate: async (): Promise<boolean> => {
    if (Platform.OS === 'web') {
      // Web doesn't support biometrics — auto-pass
      set({ locked: false });
      return true;
    }
    try {
      const LocalAuth = await import('expo-local-authentication');
      const result = await LocalAuth.authenticateAsync({
        promptMessage: 'Unlock Anima',
        fallbackLabel: 'Use passcode',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      if (result.success) {
        set({ locked: false });
        return true;
      }
      return false;
    } catch (err) {
      console.log('[BIOMETRIC] authenticate error:', err);
      return false;
    }
  },
}));
