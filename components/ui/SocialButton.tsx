import React from 'react';
import { Pressable, Text, StyleSheet, View } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { GlassSurface } from './GlassSurface';

type Props = { provider: 'google' | 'email'; label: string; onPress: () => void };

/** "Continue with Google / Email" button — real glass surface. */
export function SocialButton({ provider, label, onPress }: Props) {
  return (
    <GlassSurface borderRadius={999} intensity={20}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.container, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={styles.iconSlot}>
          <Text style={{ fontSize: 16 }}>{provider === 'google' ? 'G' : '@'}</Text>
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  container: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  iconSlot: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  label: { color: Colors.textPrimary, ...Typography.body },
});
