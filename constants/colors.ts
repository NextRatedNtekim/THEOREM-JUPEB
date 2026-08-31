/**
 * THEOREM design tokens — colors
 * Sampled directly from the provided mockups (splash gradient, buttons,
 * auth screens). Treat as close approximations, not final brand hex —
 * swap these for exact values if/when a brand guide or Figma export
 * is provided.
 */
export const Colors = {
  // Brand gradient (deep green → acid lime), used on splash + primary buttons
  primaryDark: '#5C7D26',
  primaryLight: '#ACCF4D',

  // Header gradient on auth screens goes slightly darker at the very top
  headerGradientStart: '#4B6620',
  headerGradientEnd: '#8BAE3E',

  // Neutrals
  background: '#FAFAFA',
  surface: '#FFFFFF',
  border: '#E6E6E6',
  textPrimary: '#1A1A1A',
  textSecondary: '#8A8A8A',
  placeholder: '#B3B3B3',
  disabled: '#D5D5D5',

  // Feedback / social
  success: '#4CAF50',
  error: '#E5484D',
  facebookBlue: '#1877F2',
  googleRed: '#EA4335',

  white: '#FFFFFF',
  black: '#000000',
} as const;

export const Gradients = {
  splash: [Colors.primaryDark, Colors.primaryLight] as const,
  primaryButton: [Colors.primaryDark, Colors.primaryLight] as const,
  header: [Colors.headerGradientStart, Colors.headerGradientEnd] as const,
};
