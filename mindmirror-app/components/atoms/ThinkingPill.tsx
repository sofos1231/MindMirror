import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';

import { SPRINGS } from '../../constants/design';

interface ThinkingPillProps {
  visible?: boolean;
}

export function ThinkingPill({ visible = true }: ThinkingPillProps) {
  const width   = useSharedValue(12);
  const opacity = useSharedValue(0);
  const sweepX  = useSharedValue(-80);

  useEffect(() => {
    if (visible) {
      width.value   = withSpring(72, SPRINGS.default);
      opacity.value = withTiming(1, { duration: 300 });
      sweepX.value  = -80;
      sweepX.value  = withRepeat(
        withTiming(80, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        -1,
        false,
      );
    } else {
      width.value   = withTiming(12, { duration: 200 });
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [visible]);

  const pillStyle  = useAnimatedStyle(() => ({ width: width.value, opacity: opacity.value }));
  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ translateX: sweepX.value }] }));

  return (
    <Animated.View style={[styles.pill, pillStyle]}>
      <Animated.View style={[StyleSheet.absoluteFillObject, sweepStyle]}>
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.18)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.sweep}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  sweep: {
    width: 80,
    height: 36,
  },
});
