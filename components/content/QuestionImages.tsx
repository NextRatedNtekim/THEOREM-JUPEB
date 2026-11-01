import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useImageZoom } from '../../store/ImageZoomContext';
import type { QuestionImage, ImageSlot } from '../../services/content';

/**
 * Diagrams attached to a question, an option, or the explanation. Each
 * image keeps its own proportions; tap one to view it full screen (small
 * labels in a diagram are otherwise hard to read on a phone).
 */
export function QuestionImages({
  images,
  slot,
  compact,
}: {
  images: QuestionImage[] | undefined;
  slot: ImageSlot;
  /** Smaller thumbnails, for options. */
  compact?: boolean;
}) {
  const { show } = useImageZoom();
  const mine = (images ?? []).filter((i) => i.slot === slot);
  if (mine.length === 0) return null;

  return (
    <View style={{ gap: 8, marginTop: compact ? 6 : 10 }}>
      {mine.map((img) => (
        <AutoImage key={img.id} uri={img.url} compact={compact} onPress={() => show(img.url)} />
      ))}
    </View>
  );
}

function AutoImage({ uri, compact, onPress }: { uri: string; compact?: boolean; onPress: () => void }) {
  const [ratio, setRatio] = useState(4 / 3);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <View style={styles.failed}>
        <Text style={styles.failedText}>Image couldn&apos;t be loaded</Text>
      </View>
    );
  }

  return (
    <Pressable onPress={onPress} style={compact ? styles.compactWrap : styles.wrap} accessibilityLabel="Diagram. Tap to enlarge">
      <Image
        source={{ uri }}
        style={{ width: '100%', aspectRatio: ratio, maxHeight: compact ? 130 : 320, backgroundColor: '#fff', borderRadius: 8 }}
        resizeMode="contain"
        onLoad={(e) => {
          const { width, height } = e.nativeEvent.source;
          if (width && height) setRatio(width / height);
          setLoading(false);
        }}
        onError={() => setFailed(true)}
      />
      {loading && <ActivityIndicator style={StyleSheet.absoluteFill} color="#6E9A2C" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', borderRadius: 8, overflow: 'hidden' },
  compactWrap: { width: 150, borderRadius: 8, overflow: 'hidden' },
  failed: { padding: 14, borderRadius: 8, backgroundColor: 'rgba(229,72,77,0.12)' },
  failedText: { color: '#E5484D', fontSize: 12.5 },
});
