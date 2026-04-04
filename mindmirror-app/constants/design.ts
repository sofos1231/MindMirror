export const COLORS = {
  void:       '#080808',
  surface:    'rgba(255,255,255,0.03)',
  border:     'rgba(255,255,255,0.06)',
  primary:    '#FF2D55',
  primaryDim: 'rgba(255,45,85,0.15)',
  text:       'rgba(255,255,255,0.90)',
  textMid:    'rgba(255,255,255,0.45)',
  textGhost:  'rgba(255,255,255,0.15)',
} as const;

export const FONTS = {
  serif: 'Georgia',
  sans:  undefined as string | undefined,
} as const;

export const SPRINGS = {
  default: { damping: 26, stiffness: 300 },
  bouncy:  { damping: 14, stiffness: 380 },
  slow:    { damping: 32, stiffness: 180 },
} as const;

export const SPACING = [4, 8, 12, 16, 24, 32, 48, 64] as const;
