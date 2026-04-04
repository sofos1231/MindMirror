/**
 * LiquidGlassView
 *
 * Renders Apple's native Liquid Glass material (UIGlassEffect, iOS 26+).
 * Falls back to expo-blur BlurView on iOS < 26 and on Android/web.
 *
 * Usage:
 *   <LiquidGlassView cornerRadius={24} style={styles.card}>
 *     <Text>Content on top of glass</Text>
 *   </LiquidGlassView>
 */

import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  requireNativeComponent,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';

// ─── Native view type ─────────────────────────────────────────────────────────

interface NativeProps {
  cornerRadius?: number;
  style?: ViewStyle;
}

// requireNativeComponent resolves "LiquidGlassView" → "LiquidGlassViewManager"
const NativeLiquidGlass =
  requireNativeComponent<NativeProps>('LiquidGlassView');

// ─── Version guard ────────────────────────────────────────────────────────────

const iosVersion =
  Platform.OS === 'ios' ? parseInt(Platform.Version as string, 10) : 0;

const supportsLiquidGlass = iosVersion >= 26;

// ─── Public props ─────────────────────────────────────────────────────────────

interface LiquidGlassViewProps {
  cornerRadius?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function LiquidGlassView({
  cornerRadius = 0,
  style,
  children,
}: LiquidGlassViewProps) {
  // ── iOS 26+ — real Liquid Glass ───────────────────────────────────────────
  if (supportsLiquidGlass) {
    return (
      <View
        style={[
          style,
          { borderRadius: cornerRadius, overflow: 'hidden' },
        ]}
      >
        {/* Native glass fills the container — renders behind children */}
        <NativeLiquidGlass
          cornerRadius={cornerRadius}
          style={StyleSheet.absoluteFill}
        />
        {/* Children sit on top of the glass layer */}
        {children}
      </View>
    );
  }

  // ── iOS < 26 or non-iOS — BlurView fallback ───────────────────────────────
  return (
    <BlurView
      intensity={60}
      tint="dark"
      style={[
        style,
        { borderRadius: cornerRadius, overflow: 'hidden' },
      ]}
    >
      {children}
    </BlurView>
  );
}

export default LiquidGlassView;
