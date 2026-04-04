import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
  withDelay,
  useAnimatedStyle,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { COLORS, FONTS } from '../constants/design';
import { useBiometricStore } from '../stores/biometricStore';

export function BiometricLock() {
  const { locked, authenticate } = useBiometricStore();
  const [visible, setVisible]   = useState(locked);
  const [authFailed, setAuthFailed] = useState(false);

  const overlayOpacity = useSharedValue(0);
  const iconOpacity    = useSharedValue(0);
  const failOpacity    = useSharedValue(0);

  useEffect(() => {
    if (locked) {
      setVisible(true);
      setAuthFailed(false);
      overlayOpacity.value = withTiming(1, { duration: 120 });
      iconOpacity.value    = withDelay(1000, withTiming(1, { duration: 400 }));
      failOpacity.value    = 0;
      triggerAuth();
    } else {
      // Fade out then unmount
      iconOpacity.value    = withTiming(0, { duration: 200 });
      failOpacity.value    = withTiming(0, { duration: 200 });
      overlayOpacity.value = withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) }, () => {
        runOnJS(setVisible)(false);
      });
    }
  }, [locked]);

  const triggerAuth = async () => {
    const ok = await authenticate();
    if (!ok) {
      setAuthFailed(true);
      failOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
    }
  };

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.value }));
  const iconStyle    = useAnimatedStyle(() => ({ opacity: iconOpacity.value }));
  const failStyle    = useAnimatedStyle(() => ({ opacity: failOpacity.value }));

  if (!visible) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.container, overlayStyle]}>
      {/* App name */}
      <Text style={styles.title}>anima</Text>

      {/* Lock icon — appears after 1 second, tap to re-authenticate */}
      <Animated.View style={[styles.iconRow, iconStyle]}>
        <Pressable onPress={triggerAuth} hitSlop={24} style={styles.lockButton}>
          {/* Minimal circle-dot lock symbol */}
          <Text style={styles.lockIcon}>⊙</Text>
        </Pressable>
      </Animated.View>

      {/* Authentication failed message */}
      {authFailed && (
        <Animated.View style={[styles.failRow, failStyle]}>
          <Pressable onPress={triggerAuth} hitSlop={12}>
            <Text style={styles.failText}>tap to try again</Text>
          </Pressable>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#080808',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  title: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 17,
    color: 'rgba(255,255,255,0.4)',
  },
  iconRow: {
    marginTop: 32,
    alignItems: 'center',
  },
  lockButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockIcon: {
    fontSize: 22,
    color: 'rgba(255,255,255,0.25)',
  },
  failRow: {
    marginTop: 24,
    alignItems: 'center',
  },
  failText: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 13,
    color: 'rgba(255,255,255,0.3)',
    textAlign: 'center',
  },
});
