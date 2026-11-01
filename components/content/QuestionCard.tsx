import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Bookmark, Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { GlassSurface } from '../ui/GlassSurface';
import { useTheme } from '../../store/ThemeContext';
import { useBookmarks } from '../../store/BookmarksContext';
import type { Question } from '../../services/content';
import { RichText } from './RichText';
import { QuestionImages } from './QuestionImages';

const LETTERS = ['A', 'B', 'C', 'D'];
const OPTION_SLOTS = ['OPTION_A', 'OPTION_B', 'OPTION_C', 'OPTION_D'] as const;

/**
 * One question in Read Mode.
 *  - MCQ with a known answer (past questions): options shown, the correct
 *    one highlighted, explanation below.
 *  - MCQ without an answer (practice questions): options only — practice
 *    answers are revealed by the server after a CBT is submitted.
 *  - THEORY: the question and a collapsible model answer. Theory is
 *    read-only; there is nothing to answer.
 */
export function QuestionCard({ question, index }: { question: Question; index: number }) {
  const { colors } = useTheme();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const [open, setOpen] = useState(false);
  const bookmarked = isBookmarked(question.id);
  const label = question.questionNumber ? `Q${question.questionNumber}` : `Q${index + 1}`;

  return (
    <GlassSurface borderRadius={20}>
      <View style={styles.card}>
        <View style={styles.head}>
          <Text style={[styles.meta, { color: colors.inkSoft }]}>
            {label}
            {question.year ? ` · ${question.year}` : ''}
          </Text>
          <Pressable onPress={() => toggleBookmark(question.id)} hitSlop={10} accessibilityLabel={bookmarked ? 'Remove bookmark' : 'Bookmark question'}>
            <Bookmark size={18} color={bookmarked ? colors.forest2 : colors.inkSoft} fill={bookmarked ? colors.forest2 : 'transparent'} strokeWidth={2} />
          </Pressable>
        </View>

        <RichText text={question.text} style={[styles.text, { color: colors.ink }]} />
        <QuestionImages images={question.images} slot="QUESTION" />

        {question.type === 'MCQ' ? (
          <View style={{ gap: 8, marginTop: 12 }}>
            {question.options.map((option, i) => {
              const correct = question.correctIndex === i;
              return (
                <View key={i} style={[styles.option, correct && { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
                  <Text style={[styles.optionLetter, { color: colors.inkSoft }]}>{LETTERS[i]}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionText, { color: colors.ink }]}>{option}</Text>
                    <QuestionImages images={question.images} slot={OPTION_SLOTS[i]} compact />
                  </View>
                  {correct && <Check size={16} color="#3b6d11" strokeWidth={3} />}
                </View>
              );
            })}
            {question.explanation ? (
              <View>
                <RichText text={question.explanation} style={[styles.explanation, { color: colors.inkSoft }]} />
                <QuestionImages images={question.images} slot="EXPLANATION" />
              </View>
            ) : null}
          </View>
        ) : (
          <View style={{ marginTop: 12 }}>
            <Pressable style={styles.toggle} onPress={() => setOpen((o) => !o)}>
              <Text style={[styles.toggleLabel, { color: colors.forest2 }]}>{open ? 'Hide model answer' : 'Show model answer'}</Text>
              {open ? <ChevronUp size={16} color={colors.forest2} /> : <ChevronDown size={16} color={colors.forest2} />}
            </Pressable>
            {open && (
              <View>
                {question.modelAnswer ? (
                  <RichText text={question.modelAnswer} style={[styles.answer, { color: colors.ink }]} />
                ) : (
                  <Text style={[styles.answer, { color: colors.ink }]}>No model answer has been added yet.</Text>
                )}
                <QuestionImages images={question.images} slot="EXPLANATION" />
              </View>
            )}
          </View>
        )}
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  meta: { fontSize: 11.5, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.3 },
  text: { fontSize: 14.5, fontFamily: 'Manrope_700Bold', lineHeight: 21 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  optionLetter: { width: 16, fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold' },
  optionText: { fontSize: 13.5, fontFamily: 'Manrope_600SemiBold', lineHeight: 19 },
  explanation: { fontSize: 12.5, fontFamily: 'Manrope_500Medium', lineHeight: 18, marginTop: 4 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold' },
  answer: { fontSize: 13.5, fontFamily: 'Manrope_500Medium', lineHeight: 20, marginTop: 10 },
});
