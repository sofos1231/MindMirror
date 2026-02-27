import React, { useState } from 'react';
import { View, StyleSheet, Platform, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import ThemedText from '../components/ui/ThemedText';
import LanguageSelector from '../components/settings/LanguageSelector';
import { COLORS, SPACING } from '../constants/theme';
import { useAuthStore } from '../stores/authStore';

const DEV_EMAIL = 'test@mindmirror.com';
const DEV_PASSWORD = 'testpass123';

export default function LoginScreen() {
  const { t } = useTranslation();
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [devLoading, setDevLoading] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);

  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  const handleDevLogin = async () => {
    setDevLoading(true);
    try {
      await signInWithEmail(DEV_EMAIL, DEV_PASSWORD);
    } catch (error: any) {
      Alert.alert(t('login.devLoginFailed'), error.message ?? t('login.devLoginError'));
    } finally {
      setDevLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Language globe icon */}
      <TouchableOpacity
        style={styles.globeButton}
        onPress={() => setShowLanguage(true)}
        hitSlop={12}
      >
        <Ionicons name="globe-outline" size={24} color={COLORS.textSecondary} />
      </TouchableOpacity>

      <View style={styles.content}>
        {/* Logo */}
        <View style={styles.logo}>
          <ThemedText
            variant="title"
            style={styles.logoText}
          >
            MM
          </ThemedText>
        </View>

        {/* Title */}
        <ThemedText variant="title" style={styles.title}>
          MindMirror
        </ThemedText>

        {/* Decorative divider */}
        <View style={styles.divider} />

        {/* Subtitle */}
        <ThemedText variant="caption" style={styles.subtitle}>
          {t('login.subtitle')}
        </ThemedText>

        {/* Sign In Button */}
        <View style={styles.buttonContainer}>
          {Platform.OS === 'ios' ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={16}
              style={styles.appleButton}
              onPress={async () => {
                try {
                  await signInWithApple();
                } catch (error: any) {
                  Alert.alert(t('login.signInFailed'), t('login.appleSignInError'));
                }
              }}
            />
          ) : (
            <View style={styles.placeholderButton}>
              <ThemedText variant="caption" style={styles.placeholderText}>
                {t('login.appleSignInIOS')}
              </ThemedText>
            </View>
          )}

          {/* Dev-only Skip Login */}
          {__DEV__ && (
            <TouchableOpacity
              style={styles.devButton}
              onPress={handleDevLogin}
              disabled={devLoading}
              activeOpacity={0.7}
            >
              {devLoading ? (
                <ActivityIndicator size="small" color={COLORS.gold} />
              ) : (
                <ThemedText variant="caption" style={styles.devButtonText}>
                  {t('login.skipLogin')}
                </ThemedText>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      <LanguageSelector
        visible={showLanguage}
        onClose={() => setShowLanguage(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  globeButton: {
    position: 'absolute',
    top: 60,
    right: SPACING.lg,
    zIndex: 10,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.goldSubtle,
    borderWidth: 1.5,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logoText: {
    color: COLORS.gold,
    fontSize: 36,
    fontWeight: '300',
    letterSpacing: 4,
  },
  title: {
    color: COLORS.gold,
    fontSize: 36,
    fontWeight: '300',
    letterSpacing: 4,
    marginBottom: SPACING.md,
  },
  divider: {
    width: 60,
    height: 1,
    backgroundColor: COLORS.gold,
    opacity: 0.4,
    marginBottom: SPACING.md,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    letterSpacing: 2,
    marginBottom: 80,
  },
  buttonContainer: {
    width: '100%',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  appleButton: {
    width: '100%',
    height: 52,
  },
  placeholderButton: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: COLORS.textMuted,
  },
  devButton: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderGoldSubtle,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.goldSubtle,
  },
  devButtonText: {
    color: COLORS.gold,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
});
