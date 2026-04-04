import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import { COLORS, FONTS } from '../constants/design';

const DEV_EMAIL    = 'test@mindmirror.com';
const DEV_PASSWORD = 'testpass123';

export default function LoginScreen() {
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [devLoading, setDevLoading] = useState(false);

  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  const handleDevLogin = async () => {
    setDevLoading(true);
    try {
      await signInWithEmail(DEV_EMAIL, DEV_PASSWORD);
    } catch (error: any) {
      Alert.alert('Login failed', error.message ?? 'Unknown error');
    } finally {
      setDevLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Mark */}
        <View style={styles.mark}>
          <Text style={styles.markText}>M</Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>MindMirror</Text>
        <View style={styles.hairline} />
        <Text style={styles.subtitle}>your private mirror</Text>

        {/* Auth */}
        <View style={styles.buttons}>
          {Platform.OS === 'ios' ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={12}
              style={styles.appleBtn}
              onPress={async () => {
                try {
                  await signInWithApple();
                } catch {
                  Alert.alert('Sign in failed', 'Could not sign in with Apple.');
                }
              }}
            />
          ) : (
            <View style={styles.placeholderBtn}>
              <Text style={styles.placeholderText}>Sign in with Apple (iOS only)</Text>
            </View>
          )}

          {__DEV__ && (
            <TouchableOpacity
              style={styles.devBtn}
              onPress={handleDevLogin}
              disabled={devLoading}
              activeOpacity={0.7}
            >
              {devLoading ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Text style={styles.devBtnText}>dev login</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.void,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  mark: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  markText: {
    fontFamily: FONTS.serif,
    fontSize: 28,
    color: COLORS.textMid,
    letterSpacing: 2,
  },
  title: {
    fontFamily: FONTS.serif,
    fontSize: 28,
    color: COLORS.text,
    letterSpacing: 3,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  hairline: {
    width: 32,
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textGhost,
    letterSpacing: 1.5,
    marginBottom: 72,
  },
  buttons: {
    width: '100%',
    gap: 12,
  },
  appleBtn: {
    width: '100%',
    height: 52,
  },
  placeholderBtn: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: COLORS.textGhost,
    fontSize: 14,
  },
  devBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  devBtnText: {
    color: COLORS.textMid,
    fontSize: 13,
    letterSpacing: 0.5,
  },
});
