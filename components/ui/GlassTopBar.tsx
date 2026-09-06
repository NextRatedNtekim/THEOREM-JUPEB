import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSurface } from './GlassSurface';
import { GlassColors } from '../../constants/glass-colors';

type Props = {
  title: string;
  rightIcon?: React.ComponentType<any>;
  onRightPress?: () => void;
  /** Where to go if there's no screen to go back to (e.g. after a dev reload). Defaults to Home. */
  fallbackHref?: string;
};

/** Matches .topbar across Study Notes, Practice Questions, Topic Questions. */
export function GlassTopBar({ title, rightIcon: RightIcon, onRightPress, fallbackHref = '/(tabs)' }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref as any);
  };

  return (
    <View style={[styles.row, { paddingTop: insets.top + 14 }]}>
      <GlassSurface borderRadius={14} style={styles.btnSurface}>
        <Pressable style={styles.btn} onPress={handleBack}>
          <ChevronLeft size={18} color={GlassColors.ink} strokeWidth={2} />
        </Pressable>
      </GlassSurface>
      <Text style={styles.title}>{title}</Text>
      {RightIcon ? (
        <GlassSurface borderRadius={14} style={styles.btnSurface}>
          <Pressable style={styles.btn} onPress={onRightPress}>
            <RightIcon size={17} color={GlassColors.ink} strokeWidth={2} />
          </Pressable>
        </GlassSurface>
      ) : (
        <View style={styles.btnSurface} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 6 },
  btnSurface: { width: 40, height: 40 },
  btn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 19, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
});
