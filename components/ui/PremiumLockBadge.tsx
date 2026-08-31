import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Lock } from 'lucide-react-native';
import { GlassColors } from '../../constants/glass-colors';

/**
 * Small lock badge for Premium-gated rows/cards (PRD section 13: Free/
 * Premium classification on notes + questions, locked state on tap).
 *
 * No design was supplied for this state, so this is my placement call —
 * a small pill in the top-right corner of whatever row/card it's dropped
 * into. Flagged as adjustable; swap freely once a real design lands.
 *
 * Usage: wrap a row's content in a relatively-positioned container and
 * render <PremiumLockBadge /> as an absolutely-positioned sibling, or
 * pass `inline` to render it as a normal flow element (e.g. next to a
 * title).
 */
export function PremiumLockBadge({ inline = false }: { inline?: boolean }) {
  return (
    <View style={[styles.badge, inline ? styles.inline : styles.corner]}>
      <Lock size={11} color="#173404" strokeWidth={2.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: GlassColors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    top: -4,
    right: -4,
    borderWidth: 2,
    borderColor: '#fff',
  },
  inline: {},
});
