import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import { Logo } from '../../constants/assets';
import { Colors } from '../../constants/colors';

type Props = { size?: number; variant?: 'green' | 'white'; style?: ViewStyle };

export function TheoremMark({ size = 70, variant = 'green', style }: Props) {
  const source = variant === 'white' ? (Logo as any).markWhite : (Logo as any).mark;
  if (source) {
    return <Image source={source} style={[{ width: size, height: size }, style]} resizeMode="contain" />;
  }
  return (
    <View
      style={[
        styles.placeholder,
        { width: size, height: size, borderRadius: size * 0.28, backgroundColor: variant === 'white' ? Colors.white : Colors.primaryDark },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({ placeholder: { alignItems: 'center', justifyContent: 'center' } });
