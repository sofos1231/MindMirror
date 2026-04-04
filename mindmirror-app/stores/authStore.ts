import { create } from 'zustand';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '../services/supabase';
import { Platform } from 'react-native';

interface User {
  id: string;
  email: string;
  displayName: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionDead: boolean;
  setSessionDead: (dead: boolean) => void;
  setDisplayName: (name: string) => void;
  signInWithApple: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  loadSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  sessionDead: false,
  setSessionDead: (dead) => set({ sessionDead: dead }),
  setDisplayName: (name) => set((state) => ({
    user: state.user ? { ...state.user, displayName: name } : null,
  })),

  signInWithApple: async () => {
    try {
      if (Platform.OS !== 'ios') {
        console.warn('Apple Sign-In is only available on iOS');
        return;
      }

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        throw new Error('No identity token returned from Apple');
      }

      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
      });

      if (error) throw error;

      const session = data.session;
      if (session) {
        const displayName = credential.fullName
          ? `${credential.fullName.givenName ?? ''} ${credential.fullName.familyName ?? ''}`.trim()
          : data.user?.email ?? 'User';

        await SecureStore.setItemAsync('auth-token', session.access_token);

        set({
          user: {
            id: data.user.id,
            email: data.user.email ?? '',
            displayName,
          },
          token: session.access_token,
          isAuthenticated: true,
          isLoading: false,
        });
      }
    } catch (error: any) {
      if (error.code === 'ERR_REQUEST_CANCELED') {
        return;
      }
      console.error('Apple Sign-In error:', error);
      throw error;
    }
  },

  signInWithEmail: async (email: string, password: string) => {
    try {
      set({ isLoading: true });

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // If user doesn't exist yet, sign them up first
        if (error.message?.includes('Invalid login credentials')) {
          const { data: signUpData, error: signUpError } =
            await supabase.auth.signUp({ email, password });

          if (signUpError) throw signUpError;

          // Try signing in again after signup
          const { data: retryData, error: retryError } =
            await supabase.auth.signInWithPassword({ email, password });

          if (retryError) throw retryError;

          const session = retryData.session;
          if (session) {
            await SecureStore.setItemAsync('auth-token', session.access_token);
            set({
              user: {
                id: retryData.user.id,
                email: retryData.user.email ?? '',
                displayName: 'Dev User',
              },
              token: session.access_token,
              isAuthenticated: true,
            });
          } else {
            throw new Error('Email confirmation required — check your inbox or disable email confirmation in Supabase dashboard');
          }
          return;
        }
        throw error;
      }

      const session = data.session;
      if (session) {
        await SecureStore.setItemAsync('auth-token', session.access_token);

        set({
          user: {
            id: data.user.id,
            email: data.user.email ?? '',
            displayName: data.user.user_metadata?.full_name ?? 'Dev User',
          },
          token: session.access_token,
          isAuthenticated: true,
        });
      } else {
        throw new Error('Email confirmation required — check your inbox or disable email confirmation in Supabase dashboard');
      }
    } catch (error: any) {
      console.error('Email Sign-In error:', error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    try {
      await supabase.auth.signOut();
      await SecureStore.deleteItemAsync('auth-token');
    } catch (error) {
      console.error('Sign out error:', error);
    } finally {
      set({ user: null, token: null, isAuthenticated: false });
    }
  },

  loadSession: async () => {
    // Subscribe to auth state changes — this fires on load, sign-in, sign-out,
    // and every silent token refresh (TOKEN_REFRESHED). Keeps store always current.
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        SecureStore.setItemAsync('auth-token', session.access_token).catch(() => {});
        set({
          user: {
            id: session.user.id,
            email: session.user.email ?? '',
            displayName: session.user.user_metadata?.full_name ?? session.user.email ?? 'User',
          },
          token: session.access_token,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      }
    });

    // Also do an immediate getSession so the store is populated before the
    // first onAuthStateChange fires (which can be async)
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await SecureStore.setItemAsync('auth-token', session.access_token);
        set({
          user: {
            id: session.user.id,
            email: session.user.email ?? '',
            displayName: session.user.user_metadata?.full_name ?? session.user.email ?? 'User',
          },
          token: session.access_token,
          isAuthenticated: true,
        });
      }
    } catch (error) {
      console.error('Load session error:', error);
    } finally {
      set({ isLoading: false });
    }
  },
}));
