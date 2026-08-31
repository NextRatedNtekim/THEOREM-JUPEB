import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';

type Props = {
  count: number;
  activeIndex: number;
};

/**
 * Onboarding pagination dots. Active dot always reflects the current
 * slide index — note the source mockups (Onboarding-2, Onboarding-3)
 * both show dot 1 filled despite being different slides; we treat that
 * as a static-export artifact and drive the dot from real carousel
 * state instead (flagged in chat as a PRD/UI-kit inconsistency).
 */
export function ProgressDots({ count, activeIndex }: Props) {
  return (
    <View style={styles.row}>
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, i === activeIndex ? styles.dotActive : styles.dotInactive]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { backgroundColor: Colors.textPrimary, width: 20 },
  dotInactive: { backgroundColor: Colors.disabled },
});
