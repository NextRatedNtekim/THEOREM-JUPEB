import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { SlidersHorizontal, Leaf, ChevronDown, ChevronRight, Info, Check } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { GlassColors } from '../../constants/glass-colors';
import { getSubjects, getQuestionsPerTopic } from '../../services/content';
import { useStudentProfile } from '../../store/StudentProfileContext';
import type { Subject } from '../../data/mockSubjects';

/**
 * Matches 03_possible_questions_liquid_glass.html — "Practice questions" per PRD terminology.
 *
 * Subject switcher (tapping the subject pill) has no design of its own
 * — built here as a simple functional modal per your direction to use
 * my own judgment on layout.
 */
export default function PracticeQuestionsPickerScreen() {
  const router = useRouter();
  const { subjectIds: chosenSubjectIds } = useStudentProfile();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | undefined>();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const questionsPerTopic = getQuestionsPerTopic();

  useEffect(() => {
    getSubjects().then((data) => {
      setSubjects(data);
      const defaultSubject = data.find((s) => s.id === chosenSubjectIds[0]) ?? data[0];
      setSubjectId(defaultSubject?.id ?? null);
      setSelectedTopicId(defaultSubject?.topics[0]?.id);
      setLoading(false);
    });
  }, []);

  const subject = subjects.find((s) => s.id === subjectId);
  const selectedTopic = subject?.topics.find((t) => t.id === selectedTopicId);

  const handlePickSubject = (id: string) => {
    setSubjectId(id);
    setSelectedTopicId(subjects.find((s) => s.id === id)?.topics[0]?.id);
    setSwitcherOpen(false);
  };

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title="Practice questions" rightIcon={SlidersHorizontal} onRightPress={() => {}} />

      {loading || !subject ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={GlassColors.forest1} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <GlassSurface
              borderRadius={20}
              gradientColors={['rgba(159,203,46,0.5)', 'rgba(62,90,23,0.4)']}
              style={{ marginBottom: 18 }}
            >
              <Pressable style={styles.subjectPill} onPress={() => setSwitcherOpen(true)}>
                <View style={styles.subjectPillLeft}>
                  <Leaf size={18} color="#173404" strokeWidth={2} />
                  <Text style={styles.subjectPillLabel}>{subject.name}</Text>
                </View>
                <ChevronDown size={16} color="#173404" strokeWidth={2} opacity={0.7} />
              </Pressable>
            </GlassSurface>

            <Text style={styles.fieldLabel}>Select topic</Text>
            <View style={styles.topicList}>
              {subject.topics.map((topic) => {
                const selected = topic.id === selectedTopicId;
                return (
                  <GlassSurface
                    key={topic.id}
                    borderRadius={18}
                    gradientColors={selected ? ['rgba(159,203,46,0.55)', 'rgba(200,242,74,0.35)'] : undefined}
                  >
                    <Pressable style={styles.topicRow} onPress={() => setSelectedTopicId(topic.id)}>
                      <Text style={[styles.topicLabel, selected && styles.topicLabelSelected]}>{topic.name}</Text>
                      <ChevronRight size={16} color={selected ? '#173404' : GlassColors.inkSoft} strokeWidth={2} opacity={selected ? 1 : 0.4} />
                    </Pressable>
                  </GlassSurface>
                );
              })}
            </View>

            <GlassSurface borderRadius={18} style={{ marginBottom: 16 }}>
              <View style={styles.infoCard}>
                <View style={styles.infoIcon}>
                  <Info size={17} color="#173404" strokeWidth={2} />
                </View>
                <Text style={styles.infoText}>
                  Each topic contains {questionsPerTopic} carefully selected practice questions.
                </Text>
              </View>
            </GlassSurface>
          </ScrollView>

          <Pressable
            style={styles.ctaBtn}
            disabled={!selectedTopic}
            onPress={() => selectedTopic && router.push(`/practice-questions/${selectedTopic.id}`)}
          >
            <Text style={styles.ctaLabel}>View practice questions</Text>
          </Pressable>
        </>
      )}

      <StaticGlassTabBar active="library" />

      {/* Subject switcher — my own layout call, no design provided */}
      <Modal visible={switcherOpen} transparent animationType="fade" onRequestClose={() => setSwitcherOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setSwitcherOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Choose subject</Text>
            {subjects.map((s) => (
              <Pressable key={s.id} style={styles.modalRow} onPress={() => handlePickSubject(s.id)}>
                <Text style={styles.modalRowLabel}>{s.name}</Text>
                {s.id === subjectId && <Check size={16} color={GlassColors.forest1} strokeWidth={2.5} />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 120 },

  subjectPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  subjectPillLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subjectPillLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  fieldLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.6, marginHorizontal: 4, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.4 },

  topicList: { gap: 10, marginBottom: 18 },
  topicRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15 },
  topicLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  topicLabelSelected: { color: '#173404' },

  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  infoIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(159,203,46,0.35)', alignItems: 'center', justifyContent: 'center' },
  infoText: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, lineHeight: 17 },

  ctaBtn: {
    position: 'absolute', left: 20, right: 20, bottom: 104, padding: 16, borderRadius: 18, alignItems: 'center',
    backgroundColor: GlassColors.lime, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
  },
  ctaLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.4)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  modalTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 12 },
  modalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  modalRowLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
});
