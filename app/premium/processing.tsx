import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, ShieldCheck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';

const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Matches 10 Payment Processing.
 *
 * Pure UI with simulated transitions (confirmed) — no real Paystack
 * call happens here. The three "Demo:" buttons let you manually pick
 * which outcome to preview (success/failed/delayed) since there's no
 * real backend response to react to yet. Remove the demo block when
 * wiring the actual Paystack SDK — the auto-advance-on-response logic
 * goes where handlePaystackResponse() is called out below.
 */
export default function PaymentProcessingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const rotation = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true })
    );
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.9, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    spin.start();
    breathe.start();
    return () => {
      spin.stop();
      breathe.stop();
    };
  }, []);

  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  // TODO (real integration): call the Paystack SDK/webview here, then
  // route based on its actual response instead of the demo buttons below.
  const handlePaystackResponse = (outcome: 'success' | 'failed' | 'delayed') => {
    router.replace(`/premium/${outcome}` as any);
  };
  const handleBack = () => {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/(tabs)");
  }
};
  return (
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={styles.center}>
        <View style={styles.ringWrap}>
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Svg width={104} height={104} viewBox="0 0 104 104">
              <Circle cx={52} cy={52} r={RING_RADIUS} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={4} />
              <Circle
                cx={52}
                cy={52}
                r={RING_RADIUS}
                fill="none"
                stroke={GlassColors.lime}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * 0.75}
              />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.lockBadge, { transform: [{ scale: pulse }] }]}>
            <Lock size={26} color={GlassColors.lime} strokeWidth={2} />
          </Animated.View>
        </View>

        <Text style={styles.title}>Connecting to Paystack</Text>
        <Text style={styles.subtitle}>
          Hang tight — we're redirecting you to a secure Paystack checkout to complete your ₦4,000 payment.
        </Text>

        <View style={styles.encryptionChip}>
          <ShieldCheck size={13} color="rgba(255,255,255,0.7)" strokeWidth={2} />
          <Text style={styles.encryptionText}>256-bit encrypted checkout</Text>
        </View>

        <View style={styles.demoBlock}>
          <Text style={styles.demoLabel}>Demo — pick an outcome (no real Paystack call yet)</Text>
          <View style={styles.demoRow}>
            <Pressable style={[styles.demoBtn, { backgroundColor: 'rgba(159,203,46,0.25)' }]} onPress={() => handlePaystackResponse('success')}>
              <Text style={styles.demoBtnLabel}>Success</Text>
            </Pressable>
            <Pressable style={[styles.demoBtn, { backgroundColor: 'rgba(226,75,74,0.25)' }]} onPress={() => handlePaystackResponse('failed')}>
              <Text style={styles.demoBtnLabel}>Failed</Text>
            </Pressable>
            <Pressable style={[styles.demoBtn, { backgroundColor: 'rgba(227,178,60,0.25)' }]} onPress={() => handlePaystackResponse('delayed')}>
              <Text style={styles.demoBtnLabel}>Delayed</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <Pressable style={[styles.cancelBtn, { paddingBottom: insets.bottom + 20 }]} onPress={() => handleBack()}>
        <Text style={styles.cancelLabel}>Cancel</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0D08' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  ringWrap: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  lockBadge: { position: 'absolute', width: 64, height: 64, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontFamily: 'Manrope_800ExtraBold', color: '#fff', marginBottom: 10 },
  subtitle: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 19, marginBottom: 20 },
  encryptionChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  encryptionText: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.7)' },

  demoBlock: { marginTop: 40, alignItems: 'center' },
  demoLabel: { fontSize: 10.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.35)', marginBottom: 10, textAlign: 'center' },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  demoBtnLabel: { fontSize: 11.5, fontFamily: 'Manrope_700Bold', color: '#fff' },

  cancelBtn: { alignItems: 'center', paddingTop: 8 },
  cancelLabel: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.5)' },
});
