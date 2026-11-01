import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Check, X as XIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { useTheme } from '../../store/ThemeContext';
import { useCbtSession } from '../../store/CbtSessionContext';
import { RichText } from '../../components/content/RichText';
import { QuestionImages } from '../../components/content/QuestionImages';

const OPTION_SLOTS = ['OPTION_A', 'OPTION_B', 'OPTION_C', 'OPTION_D'] as const;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function CbtReviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { session } = useCbtSession();

  if (!session) {
    return (
      <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
        <GlassBackground />
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: colors.inkSoft }]}>No session to review.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/cbt'))}>
          <ChevronLeft size={18} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={[styles.topbarTitle, { color: colors.ink }]}>Review answers</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={session.questions}
        keyExtractor={(q) => q.id}
        contentContainerStyle={styles.content}
        renderItem={({ item: question, index }) => {
          const userAnswer = session.answers[index];
          const correct = userAnswer === question.correctIndex;
          return (
            <GlassSurface borderRadius={18} style={{ marginBottom: 12 }}>
              <View style={styles.qBlock}>
                <View style={styles.qHeader}>
                  <Text style={[styles.qNum, { color: colors.inkSoft }]}>Q{index + 1}</Text>
                  <View style={[styles.resultBadge, correct ? styles.resultBadgeCorrect : styles.resultBadgeWrong]}>
                    {correct ? <Check size={12} color="#fff" strokeWidth={3} /> : <XIcon size={12} color="#fff" strokeWidth={3} />}
                    <Text style={styles.resultBadgeLabel}>{userAnswer === null ? 'Skipped' : correct ? 'Correct' : 'Incorrect'}</Text>
                  </View>
                </View>
                <RichText text={question.text} style={[styles.qText, { color: colors.ink }]} />
                <QuestionImages images={question.images} slot="QUESTION" />
                <View style={{ gap: 8, marginTop: 12 }}>
                  {question.options.map((option, optIndex) => {
                    const isCorrectOption = optIndex === question.correctIndex;
                    const isUserChoice = optIndex === userAnswer;
                    return (
                      <View
                        key={optIndex}
                        style={[
                          styles.optionRow,
                          { backgroundColor: colors.glassFill },
                          isCorrectOption && styles.optionRowCorrect,
                          isUserChoice && !isCorrectOption && styles.optionRowWrong,
                        ]}
                      >
                        <Text style={[styles.optionLetter, { color: colors.ink }]}>{OPTION_LETTERS[optIndex]}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.optionText, { color: colors.ink }]}>{option}</Text>
                          <QuestionImages images={question.images} slot={OPTION_SLOTS[optIndex]} compact />
                        </View>
                      </View>
                    );
                  })}
                </View>
                {question.explanation ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={[styles.qNum, { color: colors.inkSoft }]}>EXPLANATION</Text>
                    <RichText text={question.explanation} style={[styles.optionText, { color: colors.ink }]} />
                    <QuestionImages images={question.images} slot="EXPLANATION" />
                  </View>
                ) : null}
              </View>
            </GlassSurface>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold' },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold' },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },
  qBlock: { padding: 16 },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  qNum: { fontSize: 12, fontFamily: 'Manrope_800ExtraBold', opacity: 0.6 },
  resultBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  resultBadgeCorrect: { backgroundColor: '#6E9A2C' },
  resultBadgeWrong: { backgroundColor: '#E24B4A' },
  resultBadgeLabel: { fontSize: 10.5, fontFamily: 'Manrope_700Bold', color: '#fff' },
  qText: { fontSize: 14.5, fontFamily: 'Manrope_700Bold', lineHeight: 20 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 12 },
  optionRowCorrect: { backgroundColor: 'rgba(110,154,44,0.3)' },
  optionRowWrong: { backgroundColor: 'rgba(226,75,74,0.18)' },
  optionLetter: { fontSize: 12, fontFamily: 'Manrope_800ExtraBold', width: 18 },
  optionText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold' },
});
