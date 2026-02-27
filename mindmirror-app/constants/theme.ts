export const COLORS = {
  // Backgrounds
  bgPrimary: '#0A1628',
  bgSecondary: '#111D35',
  bgTertiary: '#162040',
  bgCard: 'rgba(255, 255, 255, 0.06)',
  bgCardHover: 'rgba(255, 255, 255, 0.10)',
  bgTabBar: '#0E1A30',

  // Gold accents
  gold: '#D4AF37',
  goldLight: '#E8CC6E',
  goldDark: '#B8942E',
  goldMuted: 'rgba(212, 175, 55, 0.15)',
  goldSubtle: 'rgba(212, 175, 55, 0.08)',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#8B9DC3',
  textMuted: '#5A6F94',

  // Borders
  borderLight: 'rgba(255, 255, 255, 0.10)',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  borderGold: 'rgba(212, 175, 55, 0.30)',
  borderGoldSubtle: 'rgba(212, 175, 55, 0.15)',

  // Semantic
  success: '#4CAF88',
  error: '#E57373',

  // Chat bubbles
  userBubble: 'rgba(212, 175, 55, 0.12)',
  userBubbleBorder: 'rgba(212, 175, 55, 0.20)',
  aiBubble: 'rgba(255, 255, 255, 0.06)',
  aiBubbleBorder: 'rgba(255, 255, 255, 0.08)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    title: 34,
  },
};

export const GLASSMORPHISM = {
  background: 'rgba(255, 255, 255, 0.06)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderRadius: 20,
  blurIntensity: 40,
  blurTint: 'dark' as const,
};

export const SHADOWS = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  subtle: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
};
