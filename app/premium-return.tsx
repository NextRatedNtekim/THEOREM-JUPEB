import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassColors } from '../constants/glass-colors';
import { usePremium } from '../store/PremiumContext';
import { verifyPremiumPayment } from '../services/account';
import { claimConfirmation, getLastCheckout, readPendingCheckouts, removePendingCheckout, resetConfirmationClaim, setLastCheckout, trackCheckoutInFlight } from '../lib/checkout';
import { useAuth } from '../store/AuthContext';

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 15; // ~30 seconds

/**
 * The page the student lands on when Paystack hands them back to the app
 * (deep link `theorem://premium-return?reference=…`).
 *
 * This screen confirms the payment itself, right away: it asks the CMS to
 * check the reference with Paystack, then reloads the premium status, and
 * keeps going until premium is on (or it gives up and shows the "payment
 * delayed" screen). It does not depend on any other screen noticing that the
 * browser closed. Premium is never granted here — only the server decides.
 *
 * It must exist as a real route, or Expo Router shows "Unmatched Route".
 */
export default function PremiumReturnScreen() {
  const router = useRouter();
  const { refresh } = usePremium();
  const { user } = useAuth();
  const { reference } = useLocalSearchParams<{ reference?: string }>();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let stopped = false;
    const endInFlight = trackCheckoutInFlight();

    (async () => {
      // The reference from the link wins; fall back to the one saved when checkout began.
      const fromLink = typeof reference === 'string' ? reference : '';
      let ref = fromLink || getLastCheckout()?.reference || '';
      // App was restarted by the return link: fall back to the reference saved before checkout.
      if (!ref && user) {
        const saved = await readPendingCheckouts(user.id);
        ref = saved[saved.length - 1]?.reference ?? '';
      }
      if (fromLink && getLastCheckout()?.reference !== fromLink) {
        setLastCheckout(fromLink);
        resetConfirmationClaim();
      }

      for (let attempt = 0; attempt < MAX_ATTEMPTS && !stopped; attempt++) {
        if (ref) {
          const result = await verifyPremiumPayment(ref).catch(() => null);
          // Paid but flagged for review (short payment / unknown student): waiting won't fix it.
          if (result && (result.status === 'underpaid' || result.status === 'unmatched_user')) break;
        }
        const me = await refresh();
        if (me?.isPremium) {
          if (ref) removePendingCheckout(ref);
          if (claimConfirmation()) router.replace('/premium/success');
          return;
        }
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      }
      if (!stopped && claimConfirmation()) router.replace('/premium/delayed');
    })();

    return () => {
      stopped = true;
      endInFlight();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={styles.center}>
        <ActivityIndicator color={GlassColors.lime} />
        <Text style={styles.text}>Confirming your payment…</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  text: { color: '#fff', fontSize: 15, fontFamily: 'Manrope_700Bold' },
});
