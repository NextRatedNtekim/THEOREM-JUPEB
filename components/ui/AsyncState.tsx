import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../store/ThemeContext';
import { HomeSkeleton, SkeletonCard, SkeletonList } from './Skeleton';

/** Consistent loading / error / empty states for data-driven screens. */
/**
 * Content loading state — a SKELETON (grey shapes with a soft shimmer in the
 * layout of what's coming), not a spinner on an empty screen. Every screen
 * that used LoadingState gets this automatically. `variant` picks the shape.
 */
export function LoadingState({ label = 'Loading…', variant = 'list', count }: { label?: string; variant?: 'list' | 'home' | 'card'; count?: number }) {
  if (variant === 'home') return <HomeSkeleton />;
  if (variant === 'card') return <SkeletonCard />;
  return (
    <View accessibilityLabel={label}>
      <SkeletonList count={count ?? 5} />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.box}>
      <Text style={[styles.title, { color: colors.ink }]}>Something went wrong</Text>
      <Text style={[styles.text, { color: colors.inkSoft }]}>{message}</Text>
      {onRetry && (
        <Pressable onPress={onRetry} style={[styles.btn, { backgroundColor: colors.lime }]}>
          <Text style={styles.btnLabel}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

export function EmptyState({ title, message }: { title: string; message?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.box}>
      <Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
      {message ? <Text style={[styles.text, { color: colors.inkSoft }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 8 },
  title: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', textAlign: 'center' },
  text: { fontSize: 13, fontFamily: 'Manrope_500Medium', textAlign: 'center', lineHeight: 19 },
  btn: { marginTop: 8, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10 },
  btnLabel: { color: '#173404', fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
});
