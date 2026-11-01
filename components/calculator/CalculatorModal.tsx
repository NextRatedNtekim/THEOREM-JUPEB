import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Delete, X } from 'lucide-react-native';
import { prettyExpression, pressKey, type CalcState } from '../../lib/calc';
import { evaluate, formatResult } from '../../lib/calc';
import { useTheme } from '../../store/ThemeContext';

type KeyDef = { label: string; key: string; kind?: 'op' | 'fn' | 'equals' };

const ROWS: KeyDef[][] = [
  [
    { label: 'C', key: 'C', kind: 'fn' },
    { label: '(', key: '(', kind: 'fn' },
    { label: ')', key: ')', kind: 'fn' },
    { label: '÷', key: '/', kind: 'op' },
  ],
  [
    { label: '7', key: '7' },
    { label: '8', key: '8' },
    { label: '9', key: '9' },
    { label: '×', key: '*', kind: 'op' },
  ],
  [
    { label: '4', key: '4' },
    { label: '5', key: '5' },
    { label: '6', key: '6' },
    { label: '−', key: '-', kind: 'op' },
  ],
  [
    { label: '1', key: '1' },
    { label: '2', key: '2' },
    { label: '3', key: '3' },
    { label: '+', key: '+', kind: 'op' },
  ],
  [
    { label: '0', key: '0' },
    { label: '.', key: '.' },
    { label: '%', key: '%', kind: 'fn' },
    { label: '⌫', key: 'DEL', kind: 'fn' },
  ],
];

/**
 * A basic calculator that opens over whatever screen the student is on
 * (CBT, Read Mode, Practice…). Normal operator precedence (2+3×4 = 14),
 * brackets and %. It works fully offline and never touches exam state.
 */
export function CalculatorModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<CalcState>({ expr: '', result: null });

  const press = (key: string) => setState((s) => pressKey(s, key));

  // While typing, show a live preview of the answer (once the expression is complete).
  const preview = (() => {
    if (state.result !== null || state.expr === '') return null;
    const open = (state.expr.match(/\(/g) ?? []).length - (state.expr.match(/\)/g) ?? []).length;
    const value = evaluate(state.expr + ')'.repeat(Math.max(0, open)));
    return value === null || !/[+\-*/%]/.test(state.expr.replace(/^-/, '')) ? null : formatResult(value);
  })();

  const shown = state.result ?? preview ?? (state.expr === '' ? '0' : '');
  const isPreview = state.result === null && preview !== null;
  const isError = state.result === 'Error';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close calculator" />
      <View style={[styles.sheet, { backgroundColor: colors.offWhite, paddingBottom: insets.bottom + 14 }]}>
        <View style={styles.header}>
          <View style={[styles.handle, { backgroundColor: colors.inkSoft }]} />
          <Text style={[styles.title, { color: colors.ink }]}>Calculator</Text>
          <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close calculator" hitSlop={10}>
            <X size={18} color={colors.ink} strokeWidth={2} />
          </Pressable>
        </View>

        <View style={styles.display}>
          <Text style={[styles.expr, { color: colors.inkSoft }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6}>
            {state.expr === '' ? ' ' : prettyExpression(state.expr)}
          </Text>
          <Text
            style={[styles.result, { color: isError ? '#E24B4A' : colors.ink, opacity: isPreview ? 0.55 : 1 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.4}
          >
            {isPreview ? `= ${shown}` : shown}
          </Text>
        </View>

        <View style={styles.pad}>
          {ROWS.map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((k) => (
                <Pressable
                  key={k.key}
                  onPress={() => press(k.key)}
                  accessibilityLabel={k.key === 'DEL' ? 'Backspace' : k.label}
                  style={({ pressed }) => [
                    styles.key,
                    { backgroundColor: k.kind === 'op' ? colors.lime : colors.glassFillStrong },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  {k.key === 'DEL' ? (
                    <Delete size={20} color={colors.ink} strokeWidth={2} />
                  ) : (
                    <Text style={[styles.keyLabel, { color: k.kind === 'op' ? '#173404' : colors.ink }, k.kind === 'fn' && { opacity: 0.8 }]}>{k.label}</Text>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
          <Pressable
            onPress={() => press('=')}
            accessibilityLabel="Equals"
            style={({ pressed }) => [styles.equals, { backgroundColor: colors.forest1 }, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.equalsLabel}>=</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.45)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10 },
  header: { alignItems: 'center', justifyContent: 'center', height: 46 },
  handle: { position: 'absolute', top: 0, width: 38, height: 4, borderRadius: 2, opacity: 0.35 },
  title: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', marginTop: 8 },
  closeBtn: { position: 'absolute', right: 0, top: 8, padding: 6 },
  display: { minHeight: 104, justifyContent: 'flex-end', alignItems: 'flex-end', paddingHorizontal: 6, paddingVertical: 8, gap: 2 },
  expr: { fontSize: 22, fontFamily: 'Manrope_600SemiBold', textAlign: 'right', alignSelf: 'stretch' },
  result: { fontSize: 44, fontFamily: 'Manrope_800ExtraBold', textAlign: 'right', alignSelf: 'stretch' },
  pad: { gap: 10, marginTop: 6 },
  row: { flexDirection: 'row', gap: 10 },
  key: { flex: 1, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  keyLabel: { fontSize: 22, fontFamily: 'Manrope_700Bold' },
  equals: { height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  equalsLabel: { fontSize: 26, fontFamily: 'Manrope_800ExtraBold', color: '#FFFFFF' },
});
