import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { COLORS, FONTS } from '../../constants/design';
import { useObservationStore } from '../../stores/observationStore';

export function OpeningObservationScreen() {
  const todaySentence = useObservationStore((s) => s.todaySentence);
  const streakDays    = useObservationStore((s) => s.streakDays);
  const screenVisible = useObservationStore((s) => s.screenVisible);
  const dismiss       = useObservationStore((s) => s.dismiss);

  const textOpacity = useSharedValue(0);
  const btnsOpacity = useSharedValue(0);

  useEffect(() => {
    if (screenVisible) {
      // Sentence fades in over 600ms
      textOpacity.value = withTiming(1, { duration: 600 });
      // Buttons appear once the sentence fade is complete
      const t = setTimeout(() => {
        btnsOpacity.value = withTiming(1, { duration: 400 });
      }, 700);
      return () => clearTimeout(t);
    } else {
      textOpacity.value = 0;
      btnsOpacity.value = 0;
    }
  }, [screenVisible]);

  const textStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value }));
  const btnsStyle = useAnimatedStyle(() => ({ opacity: btnsOpacity.value }));

  if (!screenVisible || !todaySentence) return null;

  return (
    <View style={styles.container}>
      {streakDays > 1 && (
        <Text style={styles.streakGhost}>{streakDays}</Text>
      )}
      <Animated.Text style={[styles.sentence, textStyle]}>
        {todaySentence}
      </Animated.Text>
      <Animated.View style={[styles.buttons, btnsStyle]} pointerEvents="box-none">
        <Pressable
          onPress={() => dismiss(true)}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        >
          <Text style={styles.tellMore}>tell me more</Text>
        </Pressable>
        <Pressable
          onPress={() => dismiss(false)}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        >
          <Text style={styles.notNow}>not now</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
    paddingHorizontal: 40,
  },
  streakGhost: {
    position: 'absolute',
    fontSize: 200,
    fontFamily: FONTS.serif,
    color: 'rgba(255,255,255,0.03)',
    letterSpacing: -8,
  },
  sentence: {
    fontFamily: FONTS.serif,
    fontSize: 22,
    lineHeight: 22 * 1.75,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: 40,
    marginTop: 56,
  },
  tellMore: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 15,
    color: COLORS.primary,
  },
  notNow: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 15,
    color: 'rgba(255,255,255,0.25)',
  },
});
