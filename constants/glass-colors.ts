/**
 * "Liquid Glass" design tokens — app-wide glass system. Splash/
 * Onboarding/Auth keep the brand green palette (constants/colors.ts);
 * Home/Library/CBT/Analytics/Profile use this lime/forest palette.
 * Hex values copied directly from the provided HTML mockups.
 */
export const GlassColors = {
  lime: '#C8F24A',
  limeDeep: '#9FCB2E',
  ink: '#12140F',
  inkSoft: '#2B2E23',
  offWhite: '#F5F7F8',
  forest1: '#3E5A17',
  forest2: '#6E9A2C',
  red: '#E24B4A',
  amber: '#E3B23C',

  // Surfaces are near-opaque "frosted" fills, NOT see-through glass. On Android
  // a translucent card with elevation shows its own shadow through itself
  // (the grey trails/rectangles) and expo-blur does not blur there, so cards
  // are drawn as a solid-ish fill + hairline border + outside-only shadow.
  glassFill: 'rgba(255,255,255,0.80)',
  glassFillStrong: 'rgba(255,255,255,0.94)',
  glassBorder: 'rgba(255,255,255,0.95)',
  glassDarkFill: 'rgba(63,72,52,0.96)',
  glassDarkBorder: 'rgba(255,255,255,0.14)',
  edge: 'rgba(18,20,15,0.07)',
  shadow: 'rgba(18,20,15,0.10)',
  onLime: '#12140F',
  selectedFill: 'rgba(200,242,74,0.85)',
  selectedBorder: 'rgba(120,160,30,0.55)',
  onSelected: '#173404',
  skeleton: 'rgba(18,20,15,0.07)',
  skeletonShine: 'rgba(255,255,255,0.75)',

  screenBgTop: '#F5F7F8',
  screenBgMid: '#EEF2E4',
  screenBgBottom: '#E6ECDA',

  tabBarFill: 'rgba(255,255,255,0.95)',
  tabBarBorder: 'rgba(255,255,255,0.95)',
} as const;

/**
 * Dark-mode tokens — copied directly from the dark-mode mockups
 * (01_home_tab_dark, 16_cbt_active_question_dark, 22_profile_dark,
 * 25_notifications_center_dark all use this identical set). Lime,
 * forest, red and amber are unchanged; ink/background/glass values
 * invert for a dark surface.
 */
export const GlassColorsDark = {
  ...GlassColors,
  ink: '#F1F4EC',
  inkSoft: '#B4BFA5',
  offWhite: '#0F120C',

  // Dark surfaces step LIGHTER with elevation (cards are lighter than the
  // screen) and carry a visible hairline; text on them is >= 9:1.
  glassFill: 'rgba(31,36,24,0.96)',
  glassFillStrong: 'rgba(42,49,33,0.98)',
  glassBorder: 'rgba(255,255,255,0.14)',
  glassDarkFill: 'rgba(40,50,28,0.96)',
  glassDarkBorder: 'rgba(255,255,255,0.16)',
  edge: 'rgba(255,255,255,0.06)',
  shadow: 'rgba(0,0,0,0.55)',
  onLime: '#12140F',
  // A selected option is a lime OUTLINE + faint lime tint with normal light
  // text — never light text on a lime fill (that was 1.16:1, invisible).
  selectedFill: 'rgba(200,242,74,0.16)',
  selectedBorder: 'rgba(200,242,74,0.9)',
  onSelected: '#C8F24A',
  skeleton: 'rgba(255,255,255,0.07)',
  skeletonShine: 'rgba(255,255,255,0.14)',

  screenBgTop: '#151A10',
  screenBgMid: '#0F120C',
  screenBgBottom: '#0B0D08',

  // Not given an explicit token in the source mockups' :root block, but
  // present in the compiled .tabbar rule of 01_home_tab_dark.html —
  // copied from there rather than guessed.
  tabBarFill: 'rgba(23,27,18,0.98)',
  tabBarBorder: 'rgba(255,255,255,0.14)',
} as const;

export function getGlassColors(scheme: 'light' | 'dark') {
  return scheme === 'dark' ? GlassColorsDark : GlassColors;
}

export type GlassColorSet = Record<keyof typeof GlassColors, string>;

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

export const LibraryTints = {
  notes: { bg: 'rgba(110,154,44,0.35)', fg: '#173404' },
  practiceQuestions: { bg: 'rgba(216,90,48,0.22)', fg: '#993c1d' },
  pastQuestions: { bg: 'rgba(55,138,221,0.22)', fg: '#185fa5' },
  pdfResources: { bg: 'rgba(226,75,74,0.2)', fg: '#a32d2d' },
  courseOutline: { bg: 'rgba(127,119,221,0.22)', fg: '#534ab7' },
  bookmarks: { bg: 'rgba(250,199,117,0.32)', fg: '#854f0b' },
};
