import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Mail } from 'lucide-react-native';
import { GlassSurface } from './GlassSurface';
import { GoogleLogo } from './BrandIcons';
import { useTheme } from '../../store/ThemeContext';

type Props = { provider: 'google' | 'email'; label: string; onPress: () => void; loading?: boolean; disabled?: boolean };

const BUTTON_HEIGHT = 52;

/**
 * "Continue with Google / Email".
 *
 * The Google button follows Google's sign-in branding rules: the official G
 * logo, the approved wording, Google's own light/dark button colours (white
 * with a thin grey outline in light mode, near-black in dark mode), the
 * logo-then-label layout with Android spacing (12 / 10 / 12) and the system
 * font (Roboto Medium) for the label. It is deliberately NOT restyled into
 * the app's glass look — brand buttons aren't ours to restyle.
 * The email button uses a real mail icon (it isn't a brand) on the app surface.
 */
export function SocialButton({ provider, label, onPress, loading, disabled }: Props) {
  const { colors, scheme } = useTheme();
  const blocked = Boolean(loading || disabled);

  if (provider === 'google') {
    const dark = scheme === 'dark';
    return (
      <Pressable
        onPress={onPress}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [
          styles.google,
          {
            backgroundColor: dark ? '#131314' : '#FFFFFF',
            borderColor: dark ? '#8E918F' : '#747775',
            opacity: blocked ? 0.6 : pressed ? 0.85 : 1,
          },
        ]}
      >
        {loading ? <ActivityIndicator size="small" color={dark ? '#E3E3E3' : '#1F1F1F'} style={styles.logoSlot} /> : <View style={styles.logoSlot}><GoogleLogo size={20} /></View>}
        <Text style={[styles.googleLabel, { color: dark ? '#E3E3E3' : '#1F1F1F' }]}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <GlassSurface borderRadius={999} style={{ height: BUTTON_HEIGHT }}>
      <Pressable
        onPress={onPress}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.emailRow, { opacity: blocked ? 0.6 : pressed ? 0.8 : 1 }]}
      >
        <Mail size={20} color={colors.ink} strokeWidth={2} />
        <Text style={[styles.emailLabel, { color: colors.ink }]}>{label}</Text>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  google: {
    height: BUTTON_HEIGHT,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 12,
    paddingRight: 12,
    gap: 10,
  },
  logoSlot: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  // Google's spec asks for Roboto Medium: on Android that is the system font at weight 500.
  googleLabel: { fontSize: 15, fontWeight: '500', letterSpacing: 0.1 },
  emailRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: BUTTON_HEIGHT },
  emailLabel: { fontSize: 15, fontFamily: 'Manrope_700Bold' },
});
