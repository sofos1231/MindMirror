import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GLASSMORPHISM, COLORS, SHADOWS } from '../../constants/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  intensity?: number;
  borderColor?: string;
}

export default function GlassCard({
  children,
  style,
  intensity = GLASSMORPHISM.blurIntensity,
  borderColor = COLORS.borderLight,
}: GlassCardProps) {
  return (
    <View
      style={[
        styles.container,
        SHADOWS.card,
        { borderColor },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint={GLASSMORPHISM.blurTint}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.fallback} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: GLASSMORPHISM.borderRadius,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: GLASSMORPHISM.background,
  },
  content: {
    zIndex: 1,
  },
});
