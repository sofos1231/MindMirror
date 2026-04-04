import React, { useMemo, useRef, useEffect } from 'react';
import { useWindowDimensions, StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

const MAX_STARS = 80;

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  index: number;
}

function generateStars(count: number): Star[] {
  return Array.from({ length: count }, (_, i) => ({
    x: seededRandom(i * 3 + 0),
    y: seededRandom(i * 3 + 1),
    size: 1.5 + seededRandom(i * 3 + 2) * 1.5,
    opacity: 0.04 + seededRandom(i * 7 + 3) * 0.11,
    index: i,
  }));
}

interface StarDotProps {
  star: Star;
  width: number;
  height: number;
  isNew: boolean;
}

function StarDot({ star, width, height, isNew }: StarDotProps) {
  const fadeOpacity = useSharedValue(isNew ? 0 : star.opacity);

  useEffect(() => {
    if (isNew) {
      fadeOpacity.value = withTiming(star.opacity, { duration: 2000 });
    }
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: fadeOpacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: star.x * width - star.size / 2,
          top: star.y * height - star.size / 2,
          width: star.size,
          height: star.size,
          borderRadius: star.size / 2,
          backgroundColor: 'rgba(255,255,255,1)',
          opacity: star.opacity,
        },
        animatedStyle,
      ]}
    />
  );
}

interface StarFieldProps {
  count?: number;
  memoryCount?: number;
}

export function StarField({ count, memoryCount }: StarFieldProps) {
  const { width, height } = useWindowDimensions();
  const rawCount = count ?? memoryCount ?? 0;
  const starCount = Math.min(rawCount, MAX_STARS);
  const prevCount = useRef(0);

  const stars = useMemo(() => generateStars(starCount), [starCount]);

  const rendered = stars.map((star) => (
    <StarDot
      key={star.index}
      star={star}
      width={width}
      height={height}
      isNew={star.index >= prevCount.current}
    />
  ));

  useEffect(() => {
    prevCount.current = starCount;
  });

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: -1 }]} pointerEvents="none">
      {rendered}
    </View>
  );
}
