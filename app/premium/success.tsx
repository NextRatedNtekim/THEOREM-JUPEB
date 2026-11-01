import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { usePremium, PREMIUM_DURATION_MONTHS } from '../../store/PremiumContext';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { refresh, expiresAt, amountPaid } = usePremium();
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Premium was already confirmed by the server before landing here;
    // this just makes sure the receipt shows the latest expiry date.
    refresh();
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
  }, []);

  const expiryLabel = expiresAt ? expiresAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  return (
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={styles.content}>
        <Animated.View style={[styles.checkBadge, { opacity, transform: [{ scale }] }]}>
          <Check size={40} color={GlassColors.lime} strokeWidth={3} />
        </Animated.View>
        <Text style={styles.title}>Premium activated</Text>
        <Text style={styles.subtitle}>Your payment was successful. Premium features are unlocked on this device right now.</Text>

        <View style={styles.receiptCard}>
          <ReceiptRow label="Amount paid" value={`₦${amountPaid.toLocaleString()}`} />
          <ReceiptRow label="Plan" value={`Premium — ${PREMIUM_DURATION_MONTHS} months`} bold />
          <ReceiptRow label="Valid until" value={expiryLabel} bold />
          <ReceiptRow label="Status" value="Active" valueColor={GlassColors.lime} last />
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable style={styles.primaryBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.primaryLabel}>Start exploring premium</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => router.push('/profile/subscription')}>
          <Text style={styles.secondaryLabel}>View receipt</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ReceiptRow({ label, value, bold, valueColor, last }: { label: string; value: string; bold?: boolean; valueColor?: string; last?: boolean }) {
  return (
    <View style={[styles.receiptRow, !last && styles.receiptRowBorder]}>
      <Text style={styles.receiptLabel}>{label}</Text>
      <Text style={[styles.receiptValue, bold && styles.receiptValueBold, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0D08' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  checkBadge: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(159,203,46,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 22, borderWidth: 2, borderColor: 'rgba(159,203,46,0.4)' },
  title: { fontSize: 21, fontFamily: 'Manrope_800ExtraBold', color: '#fff', marginBottom: 10 },
  subtitle: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 19, marginBottom: 28, maxWidth: 280 },
  receiptCard: { width: '100%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 18, padding: 18 },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  receiptRowBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  receiptLabel: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.55)' },
  receiptValue: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: '#fff' },
  receiptValueBold: { fontFamily: 'Manrope_800ExtraBold' },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 10 },
  primaryBtn: { backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  primaryLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  secondaryBtn: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  secondaryLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold', color: 'rgba(255,255,255,0.8)' },
});
