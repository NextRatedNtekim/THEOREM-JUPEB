import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Check, X as XIcon, Lightbulb } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../../components/ui/GlassBackground';
import { useTheme } from '../../../store/ThemeContext';
import { getPastQuestions, getSubject } from '../../../services/content';
import type { PastQuestion } from '../../../data/mockPastQuestions';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Matches 24 Past Questions — Reveal.
 *
 * Distinct interaction from the CBT engine: answer immediately reveals
 * correct/incorrect + explanation (no delayed scoring/submit-at-end
 * like Practice CBT/Exam Simulation) — matches the mockup exactly.
 * Not recorded in CBT History since it isn't a timed/scored attempt.
 */
export default function PastQuestionsRevealScreen() {
  const { subjectId, year } = useLocalSearchParams<{ subjectId: string; year: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [subjectName, setSubjectName] = useState('');
  const [questions, setQuestions] = useState<PastQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    if (!subjectId || !year) return;
    Promise.all([getSubject(subjectId), getPastQuestions(subjectId, Number(year))]).then(([subj, qs]) => {
      setSubjectName(subj?.name ?? '');
      setQuestions(qs);
      setLoading(false);
    });
  }, [subjectId, year]);

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const answered = selected !== null;

  const handleSelect = (optionIndex: number) => {
    if (answered) return;
    setSelected(optionIndex);
  };

  const handleNext = () => {
    if (isLast) {
      router.back();
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  };

  if (loading) {
    return (
      <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
        <GlassBackground />
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.forest1} />
        </View>
      </View>
    );
  }

  if (questions.length === 0) {
    return (
      <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
        <GlassBackground />
        <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <ChevronLeft size={18} color={colors.ink} strokeWidth={2} />
          </Pressable>
          <Text style={[styles.topbarTitle, { color: colors.ink }]}>{subjectName} {year}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingBox}>
          <Text style={[styles.emptyText, { color: colors.inkSoft }]}>No questions available for this year yet.</Text>
        </View>
      </View>
    );
  }

  const isCorrect = selected === question.correctIndex;

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <ChevronLeft size={18} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={[styles.topbarTitle, { color: colors.ink }]}>{subjectName} {year}</Text>
        <View style={{ width: 40 }} />
      </View>

      <Text style={[styles.progressLabel, { color: colors.inkSoft }]}>Question {index + 1} of {questions.length}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((index + 1) / questions.length) * 100}%`, backgroundColor: colors.lime }]} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.questionCard, { backgroundColor: colors.glassFillStrong }]}>
          <Text style={[styles.questionText, { color: colors.ink }]}>{question.text}</Text>
        </View>

        <View style={styles.optionsList}>
          {question.options.map((option, optIndex) => {
            const isSelected = selected === optIndex;
            const isCorrectOption = optIndex === question.correctIndex;
            const revealCorrect = answered && isCorrectOption;
            const revealWrong = answered && isSelected && !isCorrectOption;

            return (
              <Pressable
                key={optIndex}
                style={[
                  styles.optionRow,
                  { backgroundColor: colors.glassFill },
                  revealCorrect && styles.optionRowCorrect,
                  revealWrong && styles.optionRowWrong,
                ]}
                onPress={() => handleSelect(optIndex)}
                disabled={answered}
              >
                <View style={[styles.optionLetter, { backgroundColor: colors.glassFillStrong }]}>
                  <Text style={[styles.optionLetterLabel, { color: colors.ink }]}>{OPTION_LETTERS[optIndex]}</Text>
                </View>
                <Text style={[styles.optionText, { color: colors.ink }]}>{option}</Text>
                {revealCorrect && <Check size={16} color="#fff" strokeWidth={2.5} />}
                {revealWrong && <XIcon size={16} color="#fff" strokeWidth={2.5} />}
              </Pressable>
            );
          })}
        </View>

        {answered && (
          <View style={[styles.feedbackCard, isCorrect ? styles.feedbackCardCorrect : styles.feedbackCardWrong]}>
            <View style={styles.feedbackHeader}>
              {isCorrect ? <Check size={16} color="#173404" strokeWidth={3} /> : <XIcon size={16} color="#a32d2d" strokeWidth={3} />}
              <Text style={[styles.feedbackHeaderLabel, { color: colors.ink }]}>{isCorrect ? 'Correct!' : 'Not quite'}</Text>
            </View>
            <View style={styles.explanationRow}>
              <Lightbulb size={14} color={colors.inkSoft} strokeWidth={2} style={{ marginTop: 1 }} />
              <Text style={[styles.explanationText, { color: colors.inkSoft }]}>{question.explanation}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {answered && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Pressable style={[styles.nextBtn, { backgroundColor: colors.lime }]} onPress={handleNext}>
            <Text style={styles.nextLabel}>{isLast ? 'Finish' : 'Next question'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', textAlign: 'center', paddingHorizontal: 40 },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold' },
  progressLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', opacity: 0.6, paddingHorizontal: 20, marginBottom: 6 },
  progressTrack: { height: 3, backgroundColor: 'rgba(43,46,35,0.1)', marginHorizontal: 20, borderRadius: 2, overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: '100%' },
  content: { paddingHorizontal: 20, paddingBottom: 120 },
  questionCard: { borderRadius: 18, padding: 18, marginBottom: 18 },
  questionText: { fontSize: 15.5, fontFamily: 'Manrope_700Bold', lineHeight: 22 },
  optionsList: { gap: 10, marginBottom: 16 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
  optionRowCorrect: { backgroundColor: '#6E9A2C' },
  optionRowWrong: { backgroundColor: '#E24B4A' },
  optionLetter: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  optionLetterLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold' },
  optionText: { flex: 1, fontSize: 14, fontFamily: 'Manrope_600SemiBold' },
  feedbackCard: { borderRadius: 18, padding: 16, borderWidth: 1 },
  feedbackCardCorrect: { backgroundColor: 'rgba(110,154,44,0.15)', borderColor: 'rgba(110,154,44,0.35)' },
  feedbackCardWrong: { backgroundColor: 'rgba(226,75,74,0.1)', borderColor: 'rgba(226,75,74,0.3)' },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  feedbackHeaderLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  explanationRow: { flexDirection: 'row', gap: 8 },
  explanationText: { flex: 1, fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', lineHeight: 18 },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  nextBtn: { borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  nextLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});
