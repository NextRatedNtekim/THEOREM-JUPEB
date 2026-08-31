import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Check, X as XIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassColors } from '../../constants/glass-colors';
import { useCbtSession } from '../../store/CbtSessionContext';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * "Review answers" — linked from Results (Screen 17) but has NO
 * design of its own anywhere in the provided screens. Built with my
 * own judgment on layout (plain, functional, consistent with the
 * existing glass components) since PRD section 15 explicitly calls
 * for "question review where appropriate" — flag if you want this
 * redesigned once you have a mockup for it.
 */
export default function CbtReviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useCbtSession();

  if (!session) {
    return (
      <View style={styles.root}>
        <GlassBackground />
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No session to review.</Text>
        </View>
      </View>
    );
  }
  const handleBack = () => {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/(tabs)");
  }
  };
  return (
    <View style={styles.root}>
      <GlassBackground />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={handleBack}>
          <ChevronLeft size={18} color={GlassColors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={styles.topbarTitle}>Review answers</Text>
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
                  <Text style={styles.qNum}>Q{index + 1}</Text>
                  <View style={[styles.resultBadge, correct ? styles.resultBadgeCorrect : styles.resultBadgeWrong]}>
                    {correct ? <Check size={12} color="#fff" strokeWidth={3} /> : <XIcon size={12} color="#fff" strokeWidth={3} />}
                    <Text style={styles.resultBadgeLabel}>{userAnswer === null ? 'Skipped' : correct ? 'Correct' : 'Incorrect'}</Text>
                  </View>
                </View>
                <Text style={styles.qText}>{question.text}</Text>
                <View style={{ gap: 8, marginTop: 12 }}>
                  {question.options.map((option, optIndex) => {
                    const isCorrectOption = optIndex === question.correctIndex;
                    const isUserChoice = optIndex === userAnswer;
                    return (
                      <View
                        key={optIndex}
                        style={[
                          styles.optionRow,
                          isCorrectOption && styles.optionRowCorrect,
                          isUserChoice && !isCorrectOption && styles.optionRowWrong,
                        ]}
                      >
                        <Text style={styles.optionLetter}>{OPTION_LETTERS[optIndex]}</Text>
                        <Text style={styles.optionText}>{option}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            </GlassSurface>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft },

  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },

  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },
  qBlock: { padding: 16 },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  qNum: { fontSize: 12, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.inkSoft, opacity: 0.6 },
  resultBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  resultBadgeCorrect: { backgroundColor: GlassColors.forest2 },
  resultBadgeWrong: { backgroundColor: '#E24B4A' },
  resultBadgeLabel: { fontSize: 10.5, fontFamily: 'Manrope_700Bold', color: '#fff' },
  qText: { fontSize: 14.5, fontFamily: 'Manrope_700Bold', color: GlassColors.ink, lineHeight: 20 },

  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 12, padding: 12 },
  optionRowCorrect: { backgroundColor: 'rgba(110,154,44,0.3)' },
  optionRowWrong: { backgroundColor: 'rgba(226,75,74,0.18)' },
  optionLetter: { fontSize: 12, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, width: 18 },
  optionText: { flex: 1, fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.ink },
});
