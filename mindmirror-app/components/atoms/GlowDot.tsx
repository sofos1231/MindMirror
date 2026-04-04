import React, { useEffect } from 'react';
import { SPRINGS } from '../../constants/design';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';

interface GlowDotProps {
  size?: number;
  amplitude?: number; // 0–1
  active?: boolean;
}

export function GlowDot({ size = 12, amplitude = 0, active = false }: GlowDotProps) {
  const scale = useSharedValue(1);
  const shadowRadius = useSharedValue(4);
  const shadowOpacity = useSharedValue(0.4);

  useEffect(() => {
    if (!active) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    }
  }, [active]);

  useEffect(() => {
    if (active) {
      scale.value = withTiming(1.0 + amplitude * 0.8, { duration: 50 });
      shadowRadius.value = withTiming(4 + amplitude * 20, { duration: 50 });
      shadowOpacity.value = withTiming(0.4 + amplitude * 0.5, { duration: 50 });
    } else {
      shadowRadius.value = withTiming(4, { duration: 300 });
      shadowOpacity.value = withTiming(0.4, { duration: 300 });
    }
  }, [amplitude, active]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    shadowRadius: shadowRadius.value,
    shadowOpacity: shadowOpacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#FF2D55',
          shadowColor: '#FF2D55',
          shadowOffset: { width: 0, height: 0 },
          elevation: 8,
        },
        animatedStyle,
      ]}
    />
  );
}
