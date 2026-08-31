import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { X, Clock, TriangleAlert, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { useCbtSession } from '../../store/CbtSessionContext';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Matches 16 CBT — Active Question, with 18 Leave CBT Confirm as an
 * in-file bottom-sheet modal (triggered by the X button) rather than a
 * separate route — matches how the mockup shows it layered over this
 * same screen.
 */
export default function CbtActiveQuestionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, selectAnswer, goToIndex, submit } = useCbtSession();
  const [now, setNow] = useState(Date.now());
  const [leaveSheetOpen, setLeaveSheetOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const remainingSeconds = session
    ? Math.max(0, session.timeLimitSeconds - Math.floor((now - session.startedAt) / 1000))
    : 0;

  useEffect(() => {
    if (session && !session.submittedAt && remainingSeconds <= 0) {
      submit();
      router.replace('/cbt/results');
    }
  }, [remainingSeconds, session]);

  if (!session) {
    return (
      <View style={styles.root}>
        <GlassBackground />
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No active CBT session. Start one from the CBT tab.</Text>
          <Pressable style={styles.emptyBtn} onPress={() => router.replace('/(tabs)/cbt')}>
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

  const handleNext = () => {
    if (isLast) {
      submit();
      router.replace('/cbt/results');
    } else {
      goToIndex(session.currentIndex + 1);
    }
  };

  const handleSubmitAndLeave = () => {
    submit();
    setLeaveSheetOpen(false);
    router.replace('/cbt/results');
  };

  return (
    <View style={styles.root}>
      <GlassBackground />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.closeBtn} onPress={() => setLeaveSheetOpen(true)}>
          <X size={18} color={GlassColors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={styles.progressLabel}>
          Question {session.currentIndex + 1} of {session.questions.length}
        </Text>
        <View style={styles.timerChip}>
          <Clock size={13} color="#173404" strokeWidth={2} />
          <Text style={styles.timerChipLabel}>{mm}:{ss}</Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${((session.currentIndex + 1) / session.questions.length) * 100}%` },
          ]}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.subjectTag}>
          <Text style={styles.subjectTagLabel}>{question.subjectName}</Text>
        </View>

        <View style={styles.questionCard}>
          <Text style={styles.questionText}>{question.text}</Text>
        </View>

        <View style={styles.optionsList}>
          {question.options.map((option, index) => {
            const isSelected = selected === index;
            return (
              <Pressable
                key={index}
                style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                onPress={() => selectAnswer(index)}
              >
                <View style={[styles.optionLetter, isSelected && styles.optionLetterSelected]}>
                  <Text style={[styles.optionLetterLabel, isSelected && styles.optionLetterLabelSelected]}>
                    {OPTION_LETTERS[index]}
                  </Text>
                </View>
                <Text style={styles.optionText}>{option}</Text>
                {isSelected && <Check size={16} color="#173404" strokeWidth={2.5} />}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.navRow, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable
          style={[styles.navBtn, styles.navBtnPrev, session.currentIndex === 0 && { opacity: 0.4 }]}
          disabled={session.currentIndex === 0}
          onPress={() => goToIndex(session.currentIndex - 1)}
        >
          <Text style={styles.navBtnPrevLabel}>‹ Previous</Text>
        </Pressable>
        <Pressable style={[styles.navBtn, styles.navBtnNext]} onPress={handleNext}>
          <Text style={styles.navBtnNextLabel}>{isLast ? 'Submit' : 'Next ›'}</Text>
        </Pressable>
      </View>

      <Modal visible={leaveSheetOpen} transparent animationType="slide" onRequestClose={() => setLeaveSheetOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setLeaveSheetOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <View style={styles.warnBadge}>
              <TriangleAlert size={24} color="#E24B4A" strokeWidth={2} />
            </View>
            <Text style={styles.sheetTitle}>Leave this CBT?</Text>
            <Text style={styles.sheetBody}>
              You've answered {answeredCount} of {session.questions.length} questions. If you leave now,
              your attempt will be submitted and scored as-is — unanswered questions count as incorrect.
            </Text>
            <View style={styles.sheetTimerNote}>
              <Clock size={13} color={GlassColors.inkSoft} strokeWidth={2} />
              <Text style={styles.sheetTimerNoteText}>Timer will not pause — {mm}:{ss} remaining</Text>
            </View>
            <Pressable style={styles.submitLeaveBtn} onPress={handleSubmitAndLeave}>
              <Text style={styles.submitLeaveLabel}>Submit & leave</Text>
            </Pressable>
            <Pressable style={styles.stayBtn} onPress={() => setLeaveSheetOpen(false)}>
              <Text style={styles.stayLabel}>Stay and continue</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, textAlign: 'center', marginBottom: 16 },
  emptyBtn: { backgroundColor: GlassColors.lime, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12 },
  emptyBtnLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  closeBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  progressLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  timerChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(159,203,46,0.35)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14 },
  timerChipLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  progressTrack: { height: 3, backgroundColor: 'rgba(43,46,35,0.1)', marginHorizontal: 20, borderRadius: 2, overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: '100%', backgroundColor: GlassColors.lime },

  content: { flex: 1, paddingHorizontal: 20 },
  subjectTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(159,203,46,0.3)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, marginBottom: 12 },
  subjectTagLabel: { fontSize: 11.5, fontFamily: 'Manrope_700Bold', color: '#173404' },
  questionCard: { backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 18, padding: 18, marginBottom: 18 },
  questionText: { fontSize: 16, fontFamily: 'Manrope_700Bold', color: GlassColors.ink, lineHeight: 23 },

  optionsList: { gap: 10 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.55)', borderRadius: 16, padding: 14 },
  optionRowSelected: { backgroundColor: GlassColors.lime },
  optionLetter: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  optionLetterSelected: { backgroundColor: 'rgba(255,255,255,0.6)' },
  optionLetterLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  optionLetterLabelSelected: { color: '#173404' },
  optionText: { flex: 1, fontSize: 14, fontFamily: 'Manrope_600SemiBold', color: GlassColors.ink },

  navRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 12 },
  navBtn: { flex: 1, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  navBtnPrev: { backgroundColor: 'rgba(255,255,255,0.6)' },
  navBtnPrevLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  navBtnNext: { backgroundColor: GlassColors.lime },
  navBtnNextLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, alignItems: 'center' },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0', marginBottom: 20 },
  warnBadge: { width: 56, height: 56, borderRadius: 20, backgroundColor: 'rgba(226,75,74,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 18, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 10 },
  sheetBody: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, textAlign: 'center', lineHeight: 19, marginBottom: 16 },
  sheetTimerNote: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: GlassColors.offWhite, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 18, width: '100%', justifyContent: 'center' },
  sheetTimerNoteText: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft },
  submitLeaveBtn: { width: '100%', backgroundColor: '#E24B4A', borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginBottom: 10 },
  submitLeaveLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  stayBtn: { width: '100%', backgroundColor: GlassColors.lime, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  stayLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});
