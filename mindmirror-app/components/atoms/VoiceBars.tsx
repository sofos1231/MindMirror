import React, { useEffect, useRef } from 'react';
import { View, Animated, useWindowDimensions } from 'react-native';

const BAR_COUNT = 32;
const MAX_HEIGHT = 160;
const MIN_HEIGHT = 4;
const BAR_WIDTH_RATIO = 0.6;

interface VoiceBarsProps {
  amplitudes: number[];
  visible: boolean;
}

export function VoiceBars({ amplitudes, visible }: VoiceBarsProps) {
  const { width } = useWindowDimensions();
  const slotWidth = width / BAR_COUNT;
  const barWidth = slotWidth * BAR_WIDTH_RATIO;

  const barHeights = useRef(
    Array.from({ length: BAR_COUNT }, () => new Animated.Value(MIN_HEIGHT))
  ).current;

  const barOpacities = useRef(
    Array.from({ length: BAR_COUNT }, () => new Animated.Value(0.3))
  ).current;

  useEffect(() => {
    const animations = barHeights.map((heightAnim, i) => {
      const amp = visible && amplitudes[i] !== undefined ? amplitudes[i] : 0;
      const targetHeight = MIN_HEIGHT + amp * (MAX_HEIGHT - MIN_HEIGHT);
      const targetOpacity = 0.3 + amp * 0.7;

      return Animated.parallel([
        Animated.timing(heightAnim, {
          toValue: targetHeight,
          duration: 80,
          useNativeDriver: false,
        }),
        Animated.timing(barOpacities[i], {
          toValue: visible ? targetOpacity : 0.3,
          duration: 80,
          useNativeDriver: false,
        }),
      ]);
    });

    Animated.parallel(animations).start();
  }, [amplitudes, visible]);

  return (
    <View
      style={{
        width,
        height: MAX_HEIGHT,
        flexDirection: 'row',
        alignItems: 'flex-end',
        backgroundColor: 'transparent',
      }}
    >
      {barHeights.map((heightAnim, i) => (
        <View
          key={i}
          style={{
            width: slotWidth,
            height: MAX_HEIGHT,
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
        >
          <Animated.View
            style={{
              width: barWidth,
              height: heightAnim,
              borderRadius: 2,
              backgroundColor: '#FF2D55',
              opacity: barOpacities[i],
            }}
          />
        </View>
      ))}
    </View>
  );
}
