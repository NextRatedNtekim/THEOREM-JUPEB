/**
 * "Liquid Glass" design tokens.
 *
 * This is the app-wide visual language (glass surfaces, blur, floating
 * pill tab bar, Manrope type) confirmed to apply everywhere — but each
 * screen family keeps its OWN color palette:
 *   - Splash / Onboarding / Auth -> constants/colors.ts (brand green,
 *     sampled from the auth mockups)
 *   - Home / Library / Study / CBT / Analytics / Profile -> this file
 *     (lime/forest, sampled from the "liquid glass" mockups)
 *
 * Hex values below are copied directly from the provided HTML mockups'
 * CSS custom properties, so these are exact, not approximated.
 */
export const GlassColors = {
  lime: '#C8F24A',
  limeDeep: '#9FCB2E',
  ink: '#12140F',
  inkSoft: '#2B2E23',
  offWhite: '#F5F7F8',
  forest1: '#3E5A17',
  forest2: '#6E9A2C',

  // Glass fill / border approximations for RN (rgba, same values as the
  // CSS custom properties in the mockups)
  glassFill: 'rgba(255,255,255,0.42)',
  glassFillStrong: 'rgba(255,255,255,0.62)',
  glassBorder: 'rgba(255,255,255,0.55)',
  glassDarkFill: 'rgba(18,20,15,0.35)',
  glassDarkBorder: 'rgba(255,255,255,0.14)',

  screenBgTop: '#F5F7F8',
  screenBgMid: '#EEF2E4',
  screenBgBottom: '#E6ECDA',
} as const;

// Ambient background "blobs" — three soft radial blurs sitting behind
// the glass content so BlurView has color/contrast to actually blur.
// Values match the .blob-1/2/3 rules shared across every mockup.
export const GlassBlobs = [
  {
    key: 'blob-1',
    size: 260,
    top: -90,
    right: -70,
    colors: [GlassColors.lime, GlassColors.forest2] as const,
    opacity: 0.5,
  },
  {
    key: 'blob-2',
    size: 220,
    top: 260,
    left: -110,
    colors: [GlassColors.forest2, GlassColors.forest1] as const,
    opacity: 0.3,
  },
  {
    key: 'blob-3',
    size: 300,
    bottom: -120,
    right: -90,
    colors: [GlassColors.lime, 'transparent'] as const,
    opacity: 0.35,
  },
];

/** Category tint colors for Library rows (.c-1 .. .c-6 in the mockup). */
export const LibraryTints = {
  notes: { bg: 'rgba(110,154,44,0.35)', fg: '#173404' },
  practiceQuestions: { bg: 'rgba(216,90,48,0.22)', fg: '#993c1d' },
  pastQuestions: { bg: 'rgba(55,138,221,0.22)', fg: '#185fa5' },
  pdfResources: { bg: 'rgba(226,75,74,0.2)', fg: '#a32d2d' },
  courseOutline: { bg: 'rgba(127,119,221,0.22)', fg: '#534ab7' },
  bookmarks: { bg: 'rgba(250,199,117,0.32)', fg: '#854f0b' },
};
