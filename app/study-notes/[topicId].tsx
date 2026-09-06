import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Bookmark, Check, ArrowRight } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { GlassColors } from '../../constants/glass-colors';
import { getTopic, getNoteSections } from '../../services/content';
import { useNotesProgress } from '../../store/NotesProgressContext';
import type { NoteSection, Subject, Topic } from '../../data/mockSubjects';

const RING_RADIUS = 22;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Matches 06_Study Notes — Topic Content.
 *
 * Progress ring/checklist state (CONFIRMED to need real backend
 * section-read tracking) is read from NotesProgressContext — a MOCK
 * in-memory store today, the seam where backend sync plugs in later.
 */
export default function StudyNotesTopicScreen() {
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [sections, setSections] = useState<NoteSection[]>([]);
  const { isSectionRead, markSectionRead } = useNotesProgress();

  useEffect(() => {
    if (!topicId) return;
    Promise.all([getTopic(topicId), getNoteSections(topicId)]).then(([topicResult, sectionList]) => {
      setTopic(topicResult?.topic ?? null);
      setSubject(topicResult?.subject ?? null);
      setSections(sectionList);
      setLoading(false);
    });
  }, [topicId]);

  const readCount = sections.filter((s) => isSectionRead(topicId, s.id)).length;
  const progress = sections.length > 0 ? readCount / sections.length : 0;
  const ringOffset = RING_CIRCUMFERENCE * (1 - progress);

  const currentIndex = useMemo(() => sections.findIndex((s) => !isSectionRead(topicId, s.id)), [sections, topicId, isSectionRead]);

  const handleContinueReading = () => {
    if (currentIndex >= 0) markSectionRead(topicId, sections[currentIndex].id);
  };

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title={topic?.name ?? 'Notes'} rightIcon={Bookmark} onRightPress={() => {}} />

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={GlassColors.forest1} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <GlassSurface
            borderRadius={22}
            gradientColors={['rgba(159,203,46,0.55)', 'rgba(62,90,23,0.45)']}
            style={{ marginBottom: 16 }}
          >
            <View style={styles.progressCard}>
              <View>
                <Text style={styles.progressLabel}>Your progress</Text>
                <Text style={styles.progressValue}>
                  {readCount} of {sections.length} sections read
                </Text>
              </View>
              <View style={styles.ring}>
                <View style={{ transform: [{ rotate: '-90deg' }] }}>
                  <Svg width={48} height={48} viewBox="0 0 48 48">
                    <Circle cx={24} cy={24} r={RING_RADIUS} fill="none" stroke="rgba(23,52,4,0.18)" strokeWidth={4} />
                    <Circle
                      cx={24}
                      cy={24}
                      r={RING_RADIUS}
                      fill="none"
                      stroke="#173404"
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={ringOffset}
                    />
                  </Svg>
                </View>
                <Text style={styles.ringPct}>{Math.round(progress * 100)}%</Text>
              </View>
            </View>
          </GlassSurface>

          <View style={styles.sectionList}>
            {sections.map((section, index) => {
              const done = isSectionRead(topicId, section.id);
              const current = index === currentIndex;
              return (
                <GlassSurface
                  key={section.id}
                  borderRadius={16}
                  gradientColors={current ? ['rgba(159,203,46,0.5)', 'rgba(200,242,74,0.3)'] : undefined}
                >
                  <Pressable
                    style={styles.sectionRow}
                    disabled={!done && !current}
                    onPress={() => (current ? markSectionRead(topicId, section.id) : undefined)}
                  >
                    <View style={[styles.sectionNum, done && styles.sectionNumDone]}>
                      {done ? (
                        <Check size={13} color="#fff" strokeWidth={3} />
                      ) : (
                        <Text style={[styles.sectionNumLabel, !current && styles.sectionNumLabelPending]}>{index + 1}</Text>
                      )}
                    </View>
                    <Text style={[styles.sectionName, !done && !current && styles.sectionNamePending]}>
                      {section.name}
                    </Text>
                  </Pressable>
                </GlassSurface>
              );
            })}
          </View>

          {currentIndex >= 0 && (
            <Pressable style={styles.continueBtn} onPress={handleContinueReading}>
              <Text style={styles.continueLabel}>Continue reading</Text>
              <ArrowRight size={17} color="#173404" strokeWidth={2.5} />
            </Pressable>
          )}
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 130 },

  progressCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
  progressLabel: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.75, marginBottom: 4 },
  progressValue: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03' },
  ring: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  ringPct: { position: 'absolute', fontSize: 11, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  sectionList: { gap: 10, marginBottom: 16 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 15 },
  sectionNum: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.6)' },
  sectionNumDone: { backgroundColor: GlassColors.forest2 },
  sectionNumLabel: { fontSize: 12, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  sectionNumLabelPending: { color: GlassColors.inkSoft, opacity: 0.4 },
  sectionName: { fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  sectionNamePending: { color: GlassColors.inkSoft, opacity: 0.4 },

  continueBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: 16, borderRadius: 16, backgroundColor: GlassColors.lime,
  },
  continueLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});
