import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { useHardQuestionStore } from '../../stores/hardQuestionStore';

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HardQuestionScreen() {
  const insets   = useSafeAreaInsets();
  const router   = useRouter();
  const { question, loadToday, answer, dismiss } = useHardQuestionStore();

  const [showBtns, setShowBtns] = useState(false);

  // Shared with same store as HardQuestionOverlay in _layout.tsx
  const textOpacity = useSharedValue(0);
  const textY       = useSharedValue(12);
  const btnsOpacity = useSharedValue(0);

  useEffect(() => {
    loadToday();
  }, []);

  useEffect(() => {
    if (!question) return;
    textOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    textY.value       = withDelay(300, withSpring(0, SPRINGS.slow));
    const t = setTimeout(() => {
      setShowBtns(true);
      btnsOpacity.value = withTiming(1, { duration: 400 });
    }, 3000);
    return () => clearTimeout(t);
  }, [question]);

  const textStyle = useAnimatedStyle(() => ({
    opacity:   textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const btnsStyle = useAnimatedStyle(() => ({ opacity: btnsOpacity.value }));

  const handleAnswer = () => {
    answer(); // sets pendingQuestion in store, clears screenVisible
    router.replace('/(tabs)/');
  };

  const handleDismiss = () => {
    dismiss();
    router.back();
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom + 32 },
      ]}
    >
      {question ? (
        <>
          <Animated.Text style={[styles.question, textStyle]}>
            {question}
          </Animated.Text>

          {showBtns && (
            <Animated.View style={[styles.btnsRow, btnsStyle]}>
              <Pressable
                onPress={handleAnswer}
                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
              >
                <Text style={styles.btnAnswer}>i want to answer this</Text>
              </Pressable>
              <Pressable
                onPress={handleDismiss}
                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
              >
                <Text style={styles.btnDismiss}>not today</Text>
              </Pressable>
            </Animated.View>
          )}
        </>
      ) : (
        // Loading / no question state — silent, nothing shown
        <View />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.void,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  question: {
    fontFamily: FONTS.serif,
    fontSize: 24,
    lineHeight: 24 * 1.75,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
  },
  btnsRow: {
    flexDirection: 'row',
    gap: 40,
    marginTop: 48,
  },
  btnAnswer: {
    fontSize: 14,
    color: COLORS.primary,
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
  },
  btnDismiss: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.25)',
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
  },
});
