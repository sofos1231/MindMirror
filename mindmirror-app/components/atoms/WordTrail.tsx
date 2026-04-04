import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

interface WordTrailProps {
  words: string[];
}

const STYLES = [
  { fontSize: 24, color: 'rgba(255,255,255,0.95)', fontWeight: '300' as const },
  { fontSize: 19, color: 'rgba(255,255,255,0.5)',  fontWeight: '300' as const },
  { fontSize: 15, color: 'rgba(255,255,255,0.2)',  fontWeight: '300' as const },
  { fontSize: 12, color: 'rgba(255,255,255,0.08)', fontWeight: '300' as const },
];

function WordItem({ word, styleIndex }: { word: string; styleIndex: number }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(10);
  const prevWord = useRef<string | null>(null);

  useEffect(() => {
    if (prevWord.current !== word) {
      opacity.value = 0;
      translateY.value = 10;
      opacity.value = withSpring(1, { damping: 20, stiffness: 300 });
      translateY.value = withSpring(0, { damping: 20, stiffness: 300 });
      prevWord.current = word;
    }
  }, [word]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const s = STYLES[styleIndex] ?? STYLES[3];

  return (
    <Animated.View style={animatedStyle}>
      <Text style={[styles.word, { fontSize: s.fontSize, color: s.color, fontWeight: s.fontWeight }]}>
        {word}
      </Text>
    </Animated.View>
  );
}

export function WordTrail({ words }: WordTrailProps) {
  const visible = words.slice(-4);
  const reversed = [...visible].reverse(); // newest first in array

  return (
    <View style={styles.container}>
      {reversed.map((word, i) => {
        const styleIndex = reversed.length - 1 - i;
        return <WordItem key={`${word}-${i}`} word={word} styleIndex={styleIndex} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 6 },
  word: { textAlign: 'center' },
});
