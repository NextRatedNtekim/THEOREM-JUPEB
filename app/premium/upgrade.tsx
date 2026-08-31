import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Crown, Check, ShieldCheck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';

const BENEFITS = [
  'Premium notes, question banks & past-question packages',
  'Unlimited CBT & exam simulation',
  'University WhatsApp groups',
  'Priority updates & new content',
  'No ads',
];
/*
  NOTE: the source mockup's benefits list includes "AI study assistant"
  first. PRD section 32 explicitly defers the AI learning assistant to
  V2 — removed here for the same reason the Home banner copy was
  corrected earlier in this project. Flagging again since this is a
  second place the same PRD/UI mismatch showed up.
*/

/** Matches 09 Premium / Upgrade. Dark "elevated tier" treatment. */
export default function PremiumUpgradeScreen() {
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
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={handleBack}>
          <ChevronLeft size={18} color="#fff" strokeWidth={2} />
        </Pressable>
        <Text style={styles.topbarTitle}>Upgrade to premium</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.crownWrap}>
          <LinearGradient colors={[GlassColors.lime, GlassColors.forest2]} style={styles.crownBadge}>
            <Crown size={30} color="#173404" strokeWidth={2} />
          </LinearGradient>
        </View>
        <Text style={styles.title}>THEOREM Premium</Text>
        <Text style={styles.subtitle}>Unlock everything you need to walk into JUPEB fully prepared.</Text>

        <LinearGradient colors={['rgba(159,203,46,0.35)', 'rgba(62,90,23,0.25)']} style={styles.priceCard}>
          <View style={styles.oneTimeTag}>
            <Text style={styles.oneTimeTagLabel}>One-time payment</Text>
          </View>
          <Text style={styles.price}>₦4,000</Text>
          <Text style={styles.priceSub}>9 months of full access</Text>
        </LinearGradient>

        <View style={styles.benefitsList}>
          {BENEFITS.map((benefit) => (
            <View key={benefit} style={styles.benefitRow}>
              <View style={styles.benefitCheck}>
                <Check size={13} color="#fff" strokeWidth={3} />
              </View>
              <Text style={styles.benefitText}>{benefit}</Text>
            </View>
          ))}
        </View>

        <View style={styles.securityNote}>
          <ShieldCheck size={14} color={GlassColors.lime} strokeWidth={2} />
          <Text style={styles.securityText}>Secured by Paystack</Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable style={styles.ctaBtn} onPress={() => router.push('/premium/processing')}>
          <Text style={styles.ctaLabel}>Pay ₦4,000 with Paystack</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0D08' },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },

  content: { paddingHorizontal: 24, paddingBottom: 140, alignItems: 'center' },
  crownWrap: { marginTop: 24, marginBottom: 18 },
  crownBadge: { width: 74, height: 74, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 21, fontFamily: 'Manrope_800ExtraBold', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.65)', textAlign: 'center', lineHeight: 19, marginBottom: 22, maxWidth: 280 },

  priceCard: { width: '100%', borderRadius: 22, padding: 22, alignItems: 'center', marginBottom: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  oneTimeTag: { backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginBottom: 10 },
  oneTimeTagLabel: { fontSize: 11, fontFamily: 'Manrope_700Bold', color: '#fff' },
  price: { fontSize: 34, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  priceSub: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.7)', marginTop: 4 },

  benefitsList: { width: '100%', gap: 10, marginBottom: 20 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, padding: 14 },
  benefitCheck: { width: 22, height: 22, borderRadius: 8, backgroundColor: GlassColors.forest2, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: '#fff' },

  securityNote: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  securityText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.5)' },

  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingTop: 12, backgroundColor: 'rgba(11,13,8,0.85)' },
  ctaBtn: { backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  ctaLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});
