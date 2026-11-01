import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

/**
 * A faint, tiled mark carrying the signed-in student's email across the page.
 * It can't stop a phone camera, but a photo of the screen then identifies who
 * it came from — which is what discourages passing notes around. Drawn over
 * the reader, ignores touches, ~9% opacity so reading isn't affected.
 */
export function Watermark({ label }: { label: string }) {
  const rows = 9;
  const cols = 2;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: rows * cols }).map((_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return (
          <Text
            key={i}
            numberOfLines={1}
            style={[
              styles.mark,
              { top: `${(r / rows) * 100 + 2}%`, left: `${c * 50 - 8 + (r % 2) * 14}%` },
            ]}
          >
            {label}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    position: 'absolute',
    width: '70%',
    fontSize: 15,
    fontFamily: 'Manrope_700Bold',
    color: '#000000',
    opacity: 0.09,
    transform: [{ rotate: '-28deg' }],
  },
});
