import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { X, Clock, TriangleAlert, Check, Calculator, Eye } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { useTheme } from '../../store/ThemeContext';
import { useCbtSession } from '../../store/CbtSessionContext';
import { errorMessage } from '../../lib/api';
import { RichText } from '../../components/content/RichText';
import { useCalculator } from '../../store/CalculatorContext';
import { QuestionImages } from '../../components/content/QuestionImages';

const OPTION_SLOTS = ['OPTION_A', 'OPTION_B', 'OPTION_C', 'OPTION_D'] as const;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function CbtActiveQuestionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useTheme();
  const { session, selectAnswer, revealCurrentAnswer, goToIndex, submit } = useCbtSession();
  const { open: openCalculator } = useCalculator();
  const [now, setNow] = useState(Date.now());
  const [leaveSheetOpen, setLeaveSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const inFlight = useRef(false);
  // Library practice: no countdown, no auto-submit, answers on request.
  const untimed = !!session?.config.untimed;

  useEffect(() => {
    if (untimed) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [untimed]);

  const remainingSeconds = session ? Math.max(0, session.timeLimitSeconds - Math.floor((now - session.startedAt) / 1000)) : 0;

  /**
   * Sends the answers to the CMS for grading, then shows results. If the
   * request fails (offline, rate limit) the attempt is NOT lost: the
   * session stays open and the student can retry. The server accepts a
   * re-submit, so a retry after a "failed" request that actually landed is
   * safe.
   */
  const finish = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    try {
      await submit();
      router.replace('/cbt/results');
    } catch (e) {
      Alert.alert('Could not submit your answers', `${errorMessage(e)}\n\nYour answers are still saved on this screen.`, [
        { text: 'Try again', onPress: () => finish() },
        { text: 'Stay here', style: 'cancel' },
      ]);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }, [submit, router]);

  // Time's up → submit automatically (once; a failure surfaces the retry prompt above).
  useEffect(() => {
    if (session && !session.config.untimed && !session.submittedAt && remainingSeconds <= 0) finish();
  }, [remainingSeconds, session, finish]);

  if (!session) {
    return (
      <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
        <GlassBackground />
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: colors.inkSoft }]}>No active CBT session. Start one from the CBT tab.</Text>
          <Pressable style={[styles.emptyBtn, { backgroundColor: colors.lime }]} onPress={() => router.replace('/(tabs)/cbt')}>
            <Text style={styles.emptyBtnLabel}>Go to CBT</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const question = session.questions[session.currentIndex];
  const selected = session.answers[session.currentIndex];
  const isLast = session.currentIndex === session.questions.length - 1;
  const answeredCount = session.answers.filter((a) => a !== null).length;
  const mm = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const ss = String(remainingSeconds % 60).padStart(2, '0');
  const sheetBg = scheme === 'dark' ? '#1F231A' : '#fff';

  const handleReveal = async () => {
    if (revealing) return;
    setRevealing(true);
    try {
      await revealCurrentAnswer();
    } catch (e) {
      Alert.alert('Could not show the answer', errorMessage(e));
    } finally {
      setRevealing(false);
    }
  };

  const handleNext = () => {
    if (isLast) finish();
    else goToIndex(session.currentIndex + 1);
  };

  const handleSubmitAndLeave = () => {
    setLeaveSheetOpen(false);
    finish();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.closeBtn} onPress={() => setLeaveSheetOpen(true)}>
          <X size={18} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={[styles.progressLabel, { color: colors.ink }]}>Question {session.currentIndex + 1} of {session.questions.length}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable style={styles.calcBtn} onPress={openCalculator} accessibilityLabel="Open calculator" hitSlop={6}>
            <Calculator size={17} color={colors.ink} strokeWidth={2} />
          </Pressable>
          {!untimed && (
            <View style={styles.timerChip}>
              <Clock size={13} color="#173404" strokeWidth={2} />
              <Text style={styles.timerChipLabel}>{mm}:{ss}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((session.currentIndex + 1) / session.questions.length) * 100}%`, backgroundColor: colors.lime }]} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
        <View style={styles.subjectTag}>
          <Text style={styles.subjectTagLabel}>{question.subjectName}</Text>
        </View>

        <View style={[styles.questionCard, { backgroundColor: colors.glassFillStrong }]}>
          <RichText text={question.text} style={[styles.questionText, { color: colors.ink }]} />
          <QuestionImages images={question.images} slot="QUESTION" />
        </View>

        <View style={styles.optionsList}>
          {question.options.map((option, index) => {
            const isSelected = selected === index;
            const isCorrect = question.revealed && question.correctIndex === index;
            const isWrongPick = question.revealed && isSelected && !isCorrect;
            return (
              <Pressable
                key={index}
                style={[
                  styles.optionRow,
                  { backgroundColor: colors.glassFill, borderColor: colors.glassBorder, borderWidth: 1.5 },
                  // Selected = lime outline + tint (readable in both themes), not a lime fill
                  // that put light text on lime in dark mode (1.16:1).
                  isSelected && { backgroundColor: colors.selectedFill, borderColor: colors.selectedBorder },
                  isCorrect && { backgroundColor: 'rgba(110,154,44,0.28)', borderColor: '#6E9A2C' },
                  isWrongPick && { backgroundColor: 'rgba(226,75,74,0.16)', borderColor: '#E24B4A' },
                ]}
                disabled={question.revealed}
                onPress={() => selectAnswer(index)}
              >
                <View style={[styles.optionLetter, { backgroundColor: colors.glassFillStrong }, isSelected && styles.optionLetterSelected]}>
                  <Text style={[styles.optionLetterLabel, { color: colors.ink }, isSelected && styles.optionLetterLabelSelected]}>{OPTION_LETTERS[index]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optionText, { color: colors.ink }]}>{option}</Text>
                  <QuestionImages images={question.images} slot={OPTION_SLOTS[index]} compact />
                </View>
                {isCorrect ? (
                  <Check size={16} color="#3b6d11" strokeWidth={3} />
                ) : isWrongPick ? (
                  <X size={16} color="#E24B4A" strokeWidth={3} />
                ) : isSelected ? (
                  <Check size={16} color={colors.onSelected} strokeWidth={2.5} />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {untimed && !question.revealed && (
          <Pressable
            style={[styles.revealBtn, { borderColor: colors.glassBorder, backgroundColor: colors.glassFill }]}
            onPress={handleReveal}
            disabled={revealing}
            accessibilityLabel="Show correct answer and explanation"
          >
            {revealing ? <ActivityIndicator size="small" color={colors.forest2} /> : <Eye size={16} color={colors.forest2} strokeWidth={2.2} />}
            <Text style={[styles.revealLabel, { color: colors.forest2 }]}>{revealing ? 'Loading…' : 'Show answer'}</Text>
          </Pressable>
        )}

        {untimed && question.revealed && (
          <View style={[styles.explanationCard, { backgroundColor: colors.glassFillStrong }]}>
            <Text style={[styles.explanationTitle, { color: colors.inkSoft }]}>
              {question.correctIndex !== null ? `CORRECT ANSWER: ${OPTION_LETTERS[question.correctIndex]}` : 'ANSWER'}
            </Text>
            {question.explanation ? (
              <>
                <RichText text={question.explanation} style={[styles.explanationText, { color: colors.ink }]} />
                <QuestionImages images={question.images} slot="EXPLANATION" />
              </>
            ) : (
              <Text style={[styles.explanationText, { color: colors.inkSoft }]}>No explanation has been added for this question yet.</Text>
            )}
          </View>
        )}
      </ScrollView>

      <View style={[styles.navRow, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable
          style={[styles.navBtn, { backgroundColor: colors.glassFillStrong }, session.currentIndex === 0 && { opacity: 0.4 }]}
          disabled={session.currentIndex === 0}
          onPress={() => goToIndex(session.currentIndex - 1)}
        >
          <Text style={[styles.navBtnPrevLabel, { color: colors.ink }]}>‹ Previous</Text>
        </Pressable>
        <Pressable style={[styles.navBtn, { backgroundColor: colors.lime }]} onPress={handleNext} disabled={submitting}>
          <Text style={styles.navBtnNextLabel}>{submitting ? 'Submitting…' : isLast ? 'Submit' : 'Next ›'}</Text>
        </Pressable>
      </View>

      <Modal visible={leaveSheetOpen} transparent animationType="slide" onRequestClose={() => setLeaveSheetOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setLeaveSheetOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: sheetBg }]} onPress={(e) => e.stopPropagation()}>
            <View style={[styles.sheetHandle, { backgroundColor: scheme === 'dark' ? 'rgba(255,255,255,0.15)' : '#E0E0E0' }]} />
            <View style={styles.warnBadge}>
              <TriangleAlert size={24} color="#E24B4A" strokeWidth={2} />
            </View>
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Leave this CBT?</Text>
            <Text style={[styles.sheetBody, { color: colors.inkSoft }]}>
              You've answered {answeredCount} of {session.questions.length} questions. If you leave now, your attempt will be submitted and scored as-is — unanswered questions count as incorrect.
            </Text>
            {!untimed && (
              <View style={[styles.sheetTimerNote, { backgroundColor: colors.offWhite }]}>
                <Clock size={13} color={colors.inkSoft} strokeWidth={2} />
                <Text style={[styles.sheetTimerNoteText, { color: colors.inkSoft }]}>Timer will not pause — {mm}:{ss} remaining</Text>
              </View>
            )}
            <Pressable style={styles.submitLeaveBtn} onPress={handleSubmitAndLeave}>
              <Text style={styles.submitLeaveLabel}>Submit & leave</Text>
            </Pressable>
            <Pressable style={[styles.stayBtn, { backgroundColor: colors.lime }]} onPress={() => setLeaveSheetOpen(false)}>
              <Text style={styles.stayLabel}>Stay and continue</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', textAlign: 'center', marginBottom: 16 },
  emptyBtn: { borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12 },
  emptyBtnLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  progressLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold' },
  calcBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.55)' },
  timerChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(159,203,46,0.35)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14 },
  timerChipLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  progressTrack: { height: 3, backgroundColor: 'rgba(43,46,35,0.1)', marginHorizontal: 20, borderRadius: 2, overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: '100%' },
  content: { flex: 1, paddingHorizontal: 20 },
  subjectTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(159,203,46,0.3)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, marginBottom: 12 },
  subjectTagLabel: { fontSize: 11.5, fontFamily: 'Manrope_700Bold', color: '#173404' },
  questionCard: { borderRadius: 18, padding: 18, marginBottom: 18 },
  questionText: { fontSize: 16, fontFamily: 'Manrope_700Bold', lineHeight: 23 },
  optionsList: { gap: 10 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
  optionLetter: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  optionLetterSelected: { backgroundColor: 'rgba(255,255,255,0.6)' },
  optionLetterLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold' },
  optionLetterLabelSelected: { color: '#173404' },
  optionText: { fontSize: 14, fontFamily: 'Manrope_600SemiBold' },
  revealBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderRadius: 16, paddingVertical: 13, marginTop: 14 },
  revealLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  explanationCard: { borderRadius: 18, padding: 16, marginTop: 14 },
  explanationTitle: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.8, marginBottom: 8 },
  explanationText: { fontSize: 13.5, fontFamily: 'Manrope_500Medium', lineHeight: 20 },
  navRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 12 },
  navBtn: { flex: 1, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  navBtnPrevLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold' },
  navBtnNextLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.45)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, alignItems: 'center' },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, marginBottom: 20 },
  warnBadge: { width: 56, height: 56, borderRadius: 20, backgroundColor: 'rgba(226,75,74,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 18, fontFamily: 'Manrope_800ExtraBold', marginBottom: 10 },
  sheetBody: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', textAlign: 'center', lineHeight: 19, marginBottom: 16 },
  sheetTimerNote: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 18, width: '100%', justifyContent: 'center' },
  sheetTimerNoteText: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold' },
  submitLeaveBtn: { width: '100%', backgroundColor: '#E24B4A', borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginBottom: 10 },
  submitLeaveLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  stayBtn: { width: '100%', borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  stayLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});
