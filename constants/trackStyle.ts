import { BookOpen, Briefcase, Calculator, FlaskConical, Landmark, Palette } from 'lucide-react-native';
import { GlassColors } from './glass-colors';

/**
 * Admins pick a track's icon and colour from presets in the CMS (Student
 * Setup → Tracks); these maps turn the preset names into what the app draws.
 * An unknown preset falls back to the first, so a typo can never crash a screen.
 */
export const TRACK_ICONS = {
  flask: FlaskConical,
  briefcase: Briefcase,
  landmark: Landmark,
  book: BookOpen,
  calculator: Calculator,
  palette: Palette,
} as const;

export const TRACK_COLORS: Record<string, { iconColor: string; iconBg: string }> = {
  green: { iconColor: GlassColors.forest1, iconBg: 'rgba(159,203,46,0.35)' },
  amber: { iconColor: '#B27A1E', iconBg: 'rgba(230,168,66,0.25)' },
  violet: { iconColor: '#534ab7', iconBg: 'rgba(127,119,221,0.22)' },
  blue: { iconColor: '#2563EB', iconBg: 'rgba(37,99,235,0.15)' },
  rose: { iconColor: '#BE185D', iconBg: 'rgba(190,24,93,0.15)' },
  teal: { iconColor: '#0F766E', iconBg: 'rgba(15,118,110,0.18)' },
};

export function trackStyle(icon: string, color: string) {
  return {
    Icon: TRACK_ICONS[icon as keyof typeof TRACK_ICONS] ?? FlaskConical,
    ...(TRACK_COLORS[color] ?? TRACK_COLORS.green),
  };
}
