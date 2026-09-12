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

  glassFill: 'rgba(255,255,255,0.42)',
  glassFillStrong: 'rgba(255,255,255,0.62)',
  glassBorder: 'rgba(255,255,255,0.55)',
  glassDarkFill: 'rgba(18,20,15,0.35)',
  glassDarkBorder: 'rgba(255,255,255,0.14)',

  screenBgTop: '#F5F7F8',
  screenBgMid: '#EEF2E4',
  screenBgBottom: '#E6ECDA',

  tabBarFill: 'rgba(255,255,255,0.82)',
  tabBarBorder: 'rgba(255,255,255,0.75)',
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
  inkSoft: '#B9C2AC',
  offWhite: '#14170F',

  glassFill: 'rgba(255,255,255,0.07)',
  glassFillStrong: 'rgba(255,255,255,0.11)',
  glassBorder: 'rgba(255,255,255,0.09)',
  glassDarkFill: 'rgba(18,20,15,0.35)',
  glassDarkBorder: 'rgba(255,255,255,0.04)',

  screenBgTop: '#1B1F14',
  screenBgMid: '#12140F',
  screenBgBottom: '#171A11',

  // Not given an explicit token in the source mockups' :root block, but
  // present in the compiled .tabbar rule of 01_home_tab_dark.html —
  // copied from there rather than guessed.
  tabBarFill: 'rgba(255,255,255,0.09)',
  tabBarBorder: 'rgba(255,255,255,0.1)',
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
