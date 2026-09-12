import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Lock } from 'lucide-react-native';
import { GlassColors } from '../../constants/glass-colors';

export function PremiumLockBadge({ inline = false }: { inline?: boolean }) {
  return (
    <View style={[styles.badge, inline ? styles.inline : styles.corner]}>
      <Lock size={11} color="#173404" strokeWidth={2.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { width: 20, height: 20, borderRadius: 10, backgroundColor: GlassColors.lime, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', top: -4, right: -4, borderWidth: 2, borderColor: '#fff' },
  inline: {},
});
