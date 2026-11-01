import React from 'react';
import { ScrollView, StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { parseRichText } from '../../lib/richText';
import { useTheme } from '../../store/ThemeContext';

const CELL_WIDTH = 112;
const BORDER = 'rgba(128,128,128,0.45)';

/**
 * Renders question text with any pipe tables drawn as real tables
 * (scrollable sideways when wide). Plain text renders exactly as before,
 * so passing every question/explanation/answer through this is safe.
 */
export function RichText({ text, style }: { text: string | null | undefined; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  const blocks = parseRichText(text);
  if (blocks.length === 0) return null;

  return (
    <View style={{ gap: 10 }}>
      {blocks.map((block, i) =>
        block.type === 'text' ? (
          <Text key={i} style={style}>
            {block.text}
          </Text>
        ) : (
          <ScrollView key={i} horizontal showsHorizontalScrollIndicator>
            <View style={styles.table}>
              <View style={[styles.row, { backgroundColor: colors.glassFillStrong }]}>
                {block.header.map((h, c) => (
                  <View key={c} style={styles.cell}>
                    <Text style={[styles.headText, { color: colors.ink }]}>{h}</Text>
                  </View>
                ))}
              </View>
              {block.rows.map((row, r) => (
                <View key={r} style={styles.row}>
                  {block.header.map((_, c) => (
                    <View key={c} style={styles.cell}>
                      <Text style={[styles.cellText, { color: colors.ink }]}>{row[c] ?? ''}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: BORDER, borderRadius: 8, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  cell: { width: CELL_WIDTH, paddingHorizontal: 8, paddingVertical: 7, borderWidth: StyleSheet.hairlineWidth, borderColor: BORDER },
  headText: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold' },
  cellText: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', lineHeight: 17 },
});
