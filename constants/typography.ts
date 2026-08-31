/**
 * THEOREM design tokens — typography
 *
 * Font: Manrope (confirmed app-wide as part of the Liquid Glass system).
 * Loaded via @expo-google-fonts/manrope + expo-font in app/_layout.tsx.
 * Falls back to the system font automatically until fonts finish
 * loading on first launch.
 */
export const FontFamily = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
};

export const Typography = {
  h1: { fontSize: 28, fontFamily: FontFamily.extrabold, lineHeight: 34 },
  h2: { fontSize: 24, fontFamily: FontFamily.extrabold, lineHeight: 30 },
  title: { fontSize: 20, fontFamily: FontFamily.bold, lineHeight: 26 },
  body: { fontSize: 15, fontFamily: FontFamily.regular, lineHeight: 22 },
  bodySmall: { fontSize: 13, fontFamily: FontFamily.regular, lineHeight: 19 },
  label: { fontSize: 14, fontFamily: FontFamily.medium, lineHeight: 18 },
  button: { fontSize: 16, fontFamily: FontFamily.semibold, lineHeight: 20 },
  caption: { fontSize: 12, fontFamily: FontFamily.regular, lineHeight: 16 },
};
