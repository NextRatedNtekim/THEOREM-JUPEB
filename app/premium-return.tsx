import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassColors } from '../constants/glass-colors';
import { usePremium } from '../store/PremiumContext';
import { verifyPremiumPayment } from '../services/account';
import { setLastCheckout } from '../lib/checkout';

/**
 * Landing route for the deep link `theorem://premium-return?reference=…`, which
 * the CMS's payment page opens after Paystack's "Payment Successful" screen.
 *
 * Normally the Payment-processing screen is still underneath, polling — so
 * this just steps aside and lets it finish (it unlocks and routes to
 * Success). Only if that screen is gone (the app was restarted while the
 * student was paying) does this confirm the payment itself. Premium is
 * never granted here: only the server confirms it.
 *
 * Needs to exist as a real route — otherwise Expo Router shows "Unmatched Route"
 * when the OS hands the deep link to the app.
 */
export default function PremiumReturnScreen() {
  const router = useRouter();
  const { refresh } = usePremium();
  const { reference } = useLocalSearchParams<{ reference?: string }>();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (router.canGoBack()) {
      router.back();
      return;
    }

    (async () => {
      const ref = typeof reference === 'string' ? reference : '';
      if (ref) {
        setLastCheckout(ref);
        for (let attempt = 0; attempt < 4; attempt++) {
          await verifyPremiumPayment(ref).catch(() => {});
          const me = await refresh();
          if (me?.isPremium) {
            router.replace('/premium/success');
            return;
          }
          await new Promise((r) => setTimeout(r, 2500));
        }
      }
      router.replace('/premium/delayed');
    })();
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
