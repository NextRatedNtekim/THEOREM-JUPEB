import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing, Linking, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, Check, Loader } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';

/**
 * Matches 13 Verification Delayed (webhook-confirmation-pending state).
 *
 * "Check status again" is simulated (pure UI, confirmed) — it mimics a
 * short re-check and then resolves to success, standing in for the
 * real webhook-confirmation poll that will replace it once Paystack
 * is wired up server-side.
 */
export default function VerificationDelayedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 1600, easing: Easing.linear, useNativeDriver: true })
    );
    spin.start();
    return () => spin.stop();
  }, []);

  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const handleCheckStatus = () => {
    setChecking(true);
    // TODO (real integration): poll the Supabase Edge Function / Paystack
    // webhook status here instead of this fixed mock delay.
    setTimeout(() => {
      setChecking(false);
      router.replace('/premium/success');
    }, 1800);
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={styles.content}>
        <View style={styles.clockBadge}>
          <Clock size={30} color="#E3B23C" strokeWidth={2} />
        </View>
        <Text style={styles.title}>Confirming your payment</Text>
        <Text style={styles.subtitle}>
          Paystack charged your card, but we're still waiting on final confirmation. This can take a
          few minutes — you won't be charged twice.
        </Text>

        <View style={styles.refCard}>
          <View style={styles.refStatusRow}>
            <View style={styles.refDot} />
            <Text style={styles.refStatusLabel}>VERIFICATION DELAYED</Text>
          </View>
          <Text style={styles.refText}>
            Reference: <Text style={styles.refBold}>THM-8827-PXQ</Text> · ₦4,000 · Initiated 3 min ago
          </Text>
        </View>

        <View style={styles.checklist}>
          <View style={styles.checklistRow}>
            <View style={styles.checklistIconDone}>
              <Check size={12} color="#fff" strokeWidth={3} />
            </View>
            <Text style={styles.checklistLabel}>Payment received by Paystack</Text>
          </View>
          <View style={styles.checklistRow}>
            <Animated.View style={[styles.checklistIconPending, { transform: [{ rotate: spin }] }]}>
              <Loader size={13} color="rgba(255,255,255,0.6)" strokeWidth={2.5} />
            </Animated.View>
            <Text style={styles.checklistLabel}>Waiting on confirmation from our server</Text>
          </View>
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable style={styles.primaryBtn} onPress={handleCheckStatus} disabled={checking}>
          {checking ? <ActivityIndicator color="#173404" /> : <Text style={styles.primaryLabel}>Check status again</Text>}
        </Pressable>
        <Pressable
          style={styles.secondaryBtn}
          onPress={() => Linking.openURL('https://wa.me/TODO_SUPPORT_NUMBER')}
        >
          <Text style={styles.secondaryLabel}>Send receipt to support on WhatsApp</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0D08' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26 },
  clockBadge: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(227,178,60,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 22, borderWidth: 2, borderColor: 'rgba(227,178,60,0.35)' },
  title: { fontSize: 20, fontFamily: 'Manrope_800ExtraBold', color: '#fff', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 19, marginBottom: 24, maxWidth: 290 },

  refCard: { width: '100%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, padding: 16, marginBottom: 14 },
  refStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  refDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#E3B23C' },
  refStatusLabel: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', color: '#E3B23C', letterSpacing: 0.4 },
  refText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.65)', lineHeight: 18 },
  refBold: { fontFamily: 'Manrope_800ExtraBold', color: '#fff' },

  checklist: { width: '100%', gap: 10 },
  checklistRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 14 },
  checklistIconDone: { width: 22, height: 22, borderRadius: 11, backgroundColor: GlassColors.forest2, alignItems: 'center', justifyContent: 'center' },
  checklistIconPending: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  checklistLabel: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.75)' },

  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 10 },
  primaryBtn: { backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  primaryLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  secondaryBtn: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  secondaryLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: 'rgba(255,255,255,0.8)' },
});
