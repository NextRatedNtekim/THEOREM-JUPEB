import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gradients, Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout } from '../../constants/spacing';

type Props = {
  title: string;
};

/**
 * Rounded-bottom gradient header with a back chevron + centered title.
 * Matches 04_Log In, 05_Sign Up, 06_Forgot Password, 07_Verify OTP.
 */
export function AuthHeader({ title }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const handleBack = () => {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/(tabs)");
  }
};
  return (
    <LinearGradient
      colors={[...Gradients.header]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top + 12 }]}
    >
      <Pressable onPress={handleBack} hitSlop={12} style={styles.back}>
        <Text style={styles.backChevron}>‹</Text>
      </Pressable>
      <Text style={styles.title}>{title}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 24,
    paddingHorizontal: Layout.screenPadding,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    position: 'absolute',
    left: Layout.screenPadding,
    bottom: 24,
  },
  backChevron: {
    color: Colors.white,
    fontSize: 28,
    lineHeight: 28,
  },
  title: {
    ...Typography.title,
    color: Colors.white,
  },
});
