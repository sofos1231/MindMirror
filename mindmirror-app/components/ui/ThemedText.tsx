import React from 'react';
import { Text, TextStyle } from 'react-native';
import { COLORS, FONTS } from '../../constants/theme';

interface ThemedTextProps {
  variant?: 'title' | 'heading' | 'body' | 'caption' | 'muted';
  style?: TextStyle;
  children: React.ReactNode;
}

const variantStyles: Record<string, TextStyle> = {
  title: {
    fontSize: FONTS.sizes.title,
    fontWeight: '600',
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
    lineHeight: FONTS.sizes.title * 1.2,
  },
  heading: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '600',
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
    lineHeight: FONTS.sizes.xl * 1.2,
  },
  body: {
    fontSize: FONTS.sizes.md,
    fontWeight: '400',
    color: COLORS.textPrimary,
    lineHeight: FONTS.sizes.md * 1.45,
  },
  caption: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '400',
    color: COLORS.textSecondary,
    lineHeight: FONTS.sizes.sm * 1.45,
  },
  muted: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '400',
    color: COLORS.textMuted,
    lineHeight: FONTS.sizes.xs * 1.45,
  },
};

export default function ThemedText({
  variant = 'body',
  style,
  children,
}: ThemedTextProps) {
  return <Text style={[variantStyles[variant], style]}>{children}</Text>;
}
