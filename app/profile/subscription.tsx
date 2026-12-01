import { useRouter } from 'expo-router';
import { Crown, Download, MessageCircle, RefreshCw } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { type GlassColorSet } from '../../constants/glass-colors';
import { supportWhatsAppUrl } from '../../constants/support';
import { shareReceipts } from '../../lib/receipts';
import { useAuth } from '../../store/AuthContext';
import { usePremium, type Payment } from '../../store/PremiumContext';
import { useTheme } from '../../store/ThemeContext';

/** Matches Screen 28. Real data from PremiumContext where it exists. */
export default function SubscriptionPaymentsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isPremium, activatedAt, expiresAt, amountPaid, payments } = usePremium();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);

  // Newest first. Only payments the server actually recorded get a receipt.
  const history = useMemo(
    () => [...payments].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [payments]
  );

  const getReceipts = async (list: Payment[]) => {
    if (busy) return;
    if (list.length === 0) {
      Alert.alert('No receipts yet', 'Receipts are created for payments made through Paystack in the app. If you paid and do not see it here, tap Payment support.');
      return;
    }
    setBusy(true);
    try {
      await shareReceipts(list, user?.email ?? null);
    } catch (e) {
      Alert.alert('Could not create the receipt', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const fmt = (d: Date | null) => d?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) ?? '—';

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Subscription & payments" />

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        {isPremium ? (
          <>
            <GlassSurface borderRadius={20} tint="dark" gradientColors={['rgba(18,20,15,0.6)', 'rgba(43,46,35,0.4)']} style={{ marginBottom: 16 }}>
              <View style={styles.planCard}>
                <View style={[styles.planIcon, { backgroundColor: colors.lime }]}>
                  <Crown size={18} color="#173404" strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.planTitle}>THEOREM Premium</Text>
                  <Text style={styles.planSub}>9-month plan</Text>
                </View>
                <View style={[styles.activeBadge, { backgroundColor: colors.lime }]}>
                  <Text style={styles.activeBadgeLabel}>ACTIVE</Text>
                </View>
              </View>
            </GlassSurface>

            <GlassSurface borderRadius={18} style={{ marginBottom: 20 }}>
              <View style={styles.detailCard}>
                <DetailRow label="Amount paid" value={`₦${amountPaid.toLocaleString()}`} colors={colors} />
                <DetailRow label="Activated" value={fmt(activatedAt)} colors={colors} />
                <DetailRow label="Expires" value={fmt(expiresAt)} last colors={colors} />
              </View>
            </GlassSurface>

            <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>PAYMENT HISTORY</Text>
            <GlassSurface borderRadius={16} style={{ marginBottom: 20 }}>
              {history.length > 0 ? (
                history.map((p, i) => (
                  <View key={p.reference} style={[styles.historyRow, i < history.length - 1 && styles.detailRowBorder]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.historyTitle, { color: colors.ink }]}>Premium — 9 months</Text>
                      <Text style={[styles.historyMeta, { color: colors.inkSoft }]}>{fmt(new Date(p.createdAt))} · Paystack</Text>
                    </View>
                    <Text style={[styles.historyAmount, { color: colors.forest1 }]}>₦{(p.amountKobo / 100).toLocaleString()}</Text>
                    <Pressable
                      style={styles.receiptBtn}
                      hitSlop={8}
                      onPress={() => getReceipts([p])}
                      accessibilityRole="button"
                      accessibilityLabel="Download receipt"
                    >
                      <Download size={16} color={colors.forest1} strokeWidth={2} />
                    </Pressable>
                  </View>
                ))
              ) : (
                <View style={styles.historyRow}>
                  <Text style={[styles.historyMeta, { color: colors.inkSoft, flex: 1, lineHeight: 16 }]}>
                    No Paystack payment is recorded on this account, so there is no receipt to download.
                  </Text>
                </View>
              )}
            </GlassSurface>

            <View style={{ gap: 8 }}>
              <ActionRow icon={RefreshCw} label="Renew premium early" onPress={() => router.push('/premium/upgrade')} colors={colors} />
              <ActionRow
                icon={Download}
                label={busy ? 'Preparing receipt…' : history.length > 1 ? 'Download all receipts' : 'Download receipt'}
                onPress={() => getReceipts(history)}
                colors={colors}
              />
              {supportWhatsAppUrl() && <ActionRow icon={MessageCircle} label="Payment support" onPress={() => Linking.openURL(supportWhatsAppUrl()!)} colors={colors} />}
            </View>
          </>
        ) : (
          <>
            <GlassSurface borderRadius={20} style={{ marginBottom: 14 }}>
              <View style={styles.freeCard}>
                <Text style={[styles.freeTitle, { color: colors.ink }]}>You're on the Free plan</Text>
                <Text style={[styles.freeSub, { color: colors.inkSoft }]}>Upgrade to unlock premium notes, question banks, past questions and CBT resources.</Text>
                <Pressable style={[styles.upgradeBtn, { backgroundColor: colors.lime }]} onPress={() => router.push('/premium/upgrade')}>
                  <Text style={styles.upgradeBtnLabel}>Upgrade to Premium — ₦4,500</Text>
                </Pressable>
              </View>
            </GlassSurface>
            {supportWhatsAppUrl() && <ActionRow icon={MessageCircle} label="Payment support" onPress={() => Linking.openURL(supportWhatsAppUrl()!)} colors={colors} />}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value, last, colors }: { label: string; value: string; last?: boolean; colors: GlassColorSet }) {
  return (
    <View style={[styles.detailRow, !last && styles.detailRowBorder]}>
      <Text style={[styles.detailLabel, { color: colors.inkSoft }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.ink }]}>{value}</Text>
    </View>
  );
}

function ActionRow({ icon: Icon, label, onPress, colors }: { icon: any; label: string; onPress: () => void; colors: GlassColorSet }) {
  return (
    <GlassSurface borderRadius={16}>
      <Pressable style={styles.actionRow} onPress={onPress}>
        <View style={styles.actionIcon}>
          <Icon size={16} color={colors.forest1} strokeWidth={2} />
        </View>
        <Text style={[styles.actionLabel, { color: colors.ink }]}>{label}</Text>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16 },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  planIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  planTitle: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  planSub: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', marginTop: 1 },
  activeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  activeBadgeLabel: { fontSize: 10, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  detailCard: { padding: 16 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  detailRowBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(43,46,35,0.08)' },
  detailLabel: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.7 },
  detailValue: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold' },
  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', opacity: 0.6, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.4 },
  historyRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  historyTitle: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold' },
  historyMeta: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  receiptBtn: { width: 32, height: 32, borderRadius: 10, marginLeft: 12, backgroundColor: 'rgba(159,203,46,0.28)', alignItems: 'center', justifyContent: 'center' },
  historyAmount: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  actionIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(159,203,46,0.28)', alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold' },
  freeCard: { padding: 20, alignItems: 'center' },
  freeTitle: { fontSize: 15.5, fontFamily: 'Manrope_800ExtraBold', marginBottom: 6 },
  freeSub: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.65, textAlign: 'center', lineHeight: 18, marginBottom: 16 },
  upgradeBtn: { borderRadius: 16, paddingHorizontal: 20, paddingVertical: 13 },
  upgradeBtnLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});
