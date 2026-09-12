import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gradients, Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout } from '../../constants/spacing';

export function AuthHeader({ title }: { title: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[...Gradients.header]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top + 12 }]}
    >
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'))}
        hitSlop={12}
        style={styles.back}
      >
        <Text style={styles.backChevron}>‹</Text>
      </Pressable>
      <Text style={styles.title}>{title}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 24, paddingHorizontal: Layout.screenPadding, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: Layout.screenPadding, bottom: 24 },
  backChevron: { color: Colors.white, fontSize: 28, lineHeight: 28 },
  title: { ...Typography.title, color: Colors.white },
});
