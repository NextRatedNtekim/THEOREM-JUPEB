import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supportWhatsAppUrl } from '../../constants/support';
import { X, TriangleAlert } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';

export default function PaymentFailedScreen() {
  const router = useRouter();
  const { message } = useLocalSearchParams<{ message?: string }>();
  const supportUrl = supportWhatsAppUrl('Hi, my THEOREM premium payment failed.');
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={styles.content}>
        <View style={styles.xBadge}>
          <X size={36} color="#E24B4A" strokeWidth={3} />
        </View>
        <Text style={styles.title}>Payment failed</Text>
        <Text style={styles.subtitle}>{message ? `${message} You haven't been charged.` : "The payment couldn't be completed. You haven't been charged."}</Text>

        <View style={styles.reasonCard}>
          <TriangleAlert size={16} color="#E24B4A" strokeWidth={2} style={{ marginTop: 1 }} />
          <Text style={styles.reasonText}>
            <Text style={styles.reasonBold}>Reason: </Text>
            Your bank declined the transaction. This is usually due to insufficient funds or a card/transfer limit.
          </Text>
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable style={styles.primaryBtn} onPress={() => router.replace('/premium/upgrade')}>
          <Text style={styles.primaryLabel}>Try again</Text>
        </Pressable>
        {supportUrl && (
        <Pressable style={styles.secondaryBtn} onPress={() => Linking.openURL(supportUrl)}>
          <Text style={styles.secondaryLabel}>Chat with support on WhatsApp</Text>
        </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0D08' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  xBadge: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(226,75,74,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 22, borderWidth: 2, borderColor: 'rgba(226,75,74,0.4)' },
  title: { fontSize: 21, fontFamily: 'Manrope_800ExtraBold', color: '#fff', marginBottom: 10 },
  subtitle: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 19, marginBottom: 28, maxWidth: 280 },
  reasonCard: { flexDirection: 'row', gap: 10, backgroundColor: 'rgba(226,75,74,0.1)', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: 'rgba(226,75,74,0.25)' },
  reasonText: { flex: 1, fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.75)', lineHeight: 18 },
  reasonBold: { fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 10 },
  primaryBtn: { backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  primaryLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  secondaryBtn: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  secondaryLabel: { fontSize: 13.5, fontFamily: 'Manrope_700Bold', color: 'rgba(255,255,255,0.8)' },
});
