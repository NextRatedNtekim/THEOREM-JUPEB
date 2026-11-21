import React, { useEffect, useRef } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { View, Text, Pressable, StyleSheet, Animated, Easing } from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Lock, ShieldCheck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { PREMIUM_PRICE_NGN, usePremium } from '../../store/PremiumContext';
import { startPremiumCheckout, verifyPremiumPayment } from '../../services/account';
import { addPendingCheckout, claimConfirmation, removePendingCheckout, resetConfirmationClaim, setLastCheckout, trackCheckoutInFlight } from '../../lib/checkout';
import { useAuth } from '../../store/AuthContext';
import { errorMessage } from '../../lib/api';

// After the checkout page closes, Paystack's webhook usually reaches the
// CMS within seconds. Poll for it this long before calling it "delayed".
const POLL_INTERVAL_MS = 3000;
const POLL_MAX_ATTEMPTS = 10;

const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function PaymentProcessingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { refresh } = usePremium();
  const { user } = useAuth();
  const cancelled = useRef(false);
  const rotation = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    const spin = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }));
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.9, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    spin.start();
    breathe.start();
    return () => { spin.stop(); breathe.stop(); };
  }, []);

  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  // The real payment flow:
  //  1. ask the CMS to start a Paystack transaction (it tags it with this
  //     student's id so the webhook knows who paid),
  //  2. open Paystack's hosted checkout,
  //  3. when it closes, poll the CMS until the webhook has granted premium.
  // Premium is never granted by this screen — only confirmed by the server.
  useEffect(() => {
    cancelled.current = false;
    const endInFlight = trackCheckoutInFlight();
    (async () => {
      try {
        const checkout = await startPremiumCheckout();
        setLastCheckout(checkout.reference);
        resetConfirmationClaim();
        // Saved on the phone BEFORE the Paystack page opens: if the app is closed while the student
        // pays, the payment is still re-checked the next time the app starts or resumes.
        if (user) await addPendingCheckout(user.id, checkout.reference);
        // An auth session (not a plain browser) so the page Paystack ends on can hand the
        // student straight back to the app: CMS /api/payment/callback → theorem://premium-return.
        // Whether they come back that way or just close the tab, the polling below confirms the payment.
        await WebBrowser.openAuthSessionAsync(checkout.authorizationUrl, Linking.createURL('premium-return'));
        for (let attempt = 0; attempt < POLL_MAX_ATTEMPTS; attempt++) {
          if (cancelled.current) return;
          // Ask the CMS to confirm with Paystack itself every other round — this unlocks
          // premium even if Paystack's webhook is late or not set up.
          if (attempt % 2 === 0) await verifyPremiumPayment(checkout.reference).catch(() => {});
          const me = await refresh();
          if (me?.isPremium) {
            removePendingCheckout(checkout.reference);
            if (claimConfirmation()) router.replace('/premium/success');
            return;
          }
          await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
        }
        if (!cancelled.current && claimConfirmation()) router.replace('/premium/delayed');
      } catch (e) {
        if (cancelled.current) return;
        router.replace({ pathname: '/premium/failed', params: { message: errorMessage(e, 'We could not start the payment.') } });
      }
    })();
    return () => {
      cancelled.current = true;
      endInFlight();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={styles.center}>
        <View style={styles.ringWrap}>
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <View style={{ transform: [{ rotate: '-90deg' }] }}>
              <Svg width={104} height={104} viewBox="0 0 104 104">
                <Circle cx={52} cy={52} r={RING_RADIUS} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={4} />
                <Circle cx={52} cy={52} r={RING_RADIUS} fill="none" stroke={GlassColors.lime} strokeWidth={4} strokeLinecap="round" strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={RING_CIRCUMFERENCE * 0.75} />
              </Svg>
            </View>
          </Animated.View>
          <Animated.View style={[styles.lockBadge, { transform: [{ scale: pulse }] }]}>
            <Lock size={26} color={GlassColors.lime} strokeWidth={2} />
          </Animated.View>
        </View>

        <Text style={styles.title}>Connecting to Paystack</Text>
        <Text style={styles.subtitle}>{`Hang tight — we're opening a secure Paystack checkout to complete your ₦${PREMIUM_PRICE_NGN.toLocaleString()} payment. Come back here once you've paid.`}</Text>

        <View style={styles.encryptionChip}>
          <ShieldCheck size={13} color="rgba(255,255,255,0.7)" strokeWidth={2} />
          <Text style={styles.encryptionText}>256-bit encrypted checkout</Text>
        </View>

      </View>

      <Pressable style={[styles.cancelBtn, { paddingBottom: insets.bottom + 20 }]} onPress={() => (router.canGoBack() ? router.back() : router.replace('/premium/upgrade'))}>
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
