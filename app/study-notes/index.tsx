import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Search, Folder, ChevronRight, CloudDownload, Check } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { GlassColors } from '../../constants/glass-colors';
import { getSubjects } from '../../services/content';
import { useStudentProfile } from '../../store/StudentProfileContext';
import type { Subject } from '../../data/mockSubjects';

/**
 * Matches 05_study_notes_subjects_liquid_glass.html.
 *
 * Confirmed: since PDF Resources was removed, Study Notes now owns its
 * own offline/download affordance directly on each topic row (per PRD
 * section 11 — downloaded content should remain accessible offline).
 * MOCK: download state is local-only (no real file download or
 * expo-sqlite persistence yet) — toggling just flips a local flag so
 * the UI/UX is real, wiring to actual offline storage comes later.
 */
export default function StudyNotesScreen() {
  const router = useRouter();
  const { subjectIds: chosenSubjectIds } = useStudentProfile();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);
  const [downloadedTopicIds, setDownloadedTopicIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    getSubjects().then((data) => {
      setSubjects(data);
      setActiveSubjectId(chosenSubjectIds[0] ?? data[0]?.id ?? null);
      setLoading(false);
    });
  }, []);

  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  const toggleDownload = (topicId: string) => {
    setDownloadedTopicIds((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  };

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title="Study notes" rightIcon={Search} onRightPress={() => {}} />

      {loading || !activeSubject ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={GlassColors.forest1} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectScroll}>
            {subjects.map((subject) => {
              const active = subject.id === activeSubjectId;
              return (
                <Pressable key={subject.id} onPress={() => setActiveSubjectId(subject.id)}>
                  {active ? (
                    <View style={styles.subjectChipActive}>
                      <Text style={styles.subjectChipActiveLabel}>{subject.name}</Text>
                    </View>
                  ) : (
                    <GlassSurface borderRadius={16} style={{ marginRight: 10 }}>
                      <View style={styles.subjectChip}>
                        <Text style={styles.subjectChipLabel}>{subject.name}</Text>
                      </View>
                    </GlassSurface>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.topicList}>
            {activeSubject.topics.length === 0 ? (
              <Text style={styles.emptyText}>No topics added for {activeSubject.name} yet.</Text>
            ) : (
              activeSubject.topics.map((topic) => {
                const downloaded = downloadedTopicIds.has(topic.id);
                return (
                  <GlassSurface key={topic.id} borderRadius={18}>
                    <Pressable
                      style={styles.topicRow}
                      onPress={() => router.push(`/study-notes/${topic.id}`)}
                    >
                      <View style={styles.folderIcon}>
                        <Folder size={18} color="#173404" strokeWidth={2} />
                      </View>
                      <Text style={styles.topicName}>{topic.name}</Text>
                      <Pressable
                        hitSlop={8}
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleDownload(topic.id);
                        }}
                        style={[styles.downloadBtn, downloaded && styles.downloadBtnDone]}
                      >
                        {downloaded ? (
                          <Check size={14} color="#173404" strokeWidth={2.5} />
                        ) : (
                          <CloudDownload size={15} color={GlassColors.inkSoft} strokeWidth={2} opacity={0.6} />
                        )}
                      </Pressable>
                      <ChevronRight size={16} color={GlassColors.inkSoft} strokeWidth={2} opacity={0.4} />
                    </Pressable>
                  </GlassSurface>
                );
              })
            )}
          </View>

          <GlassSurface borderRadius={18} style={{ marginTop: 16 }}>
            <View style={styles.footerNote}>
              <View style={styles.footerIcon}>
                <CloudDownload size={17} color="#173404" strokeWidth={2} />
              </View>
              <Text style={styles.footerText}>
                Tap the cloud icon on a topic to save it for offline reading.
              </Text>
            </View>
          </GlassSurface>
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },

  subjectScroll: { marginBottom: 18 },
  subjectChip: { paddingHorizontal: 20, paddingVertical: 11 },
  subjectChipLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.65 },
  subjectChipActive: {
    paddingHorizontal: 20, paddingVertical: 11, borderRadius: 16, marginRight: 10,
    backgroundColor: GlassColors.lime, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
  },
  subjectChipActiveLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: '#173404' },

  topicList: { gap: 10 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, textAlign: 'center', paddingVertical: 24 },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  folderIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(110,154,44,0.32)', alignItems: 'center', justifyContent: 'center' },
  topicName: { flex: 1, fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  downloadBtn: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.5)' },
  downloadBtnDone: { backgroundColor: GlassColors.lime },

  footerNote: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  footerIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(159,203,46,0.35)', alignItems: 'center', justifyContent: 'center' },
  footerText: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, lineHeight: 17 },
});
