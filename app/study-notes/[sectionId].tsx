import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FileText, ChevronRight, Lock, CheckCircle2, Download, Trash2, WifiOff } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/AsyncState';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { usePremium } from '../../store/PremiumContext';
import { useSubjects } from '../../hooks/useSubjects';
import { useAsync } from '../../hooks/useAsync';
import { ApiError, errorMessage } from '../../lib/api';
import {
  canOpenOffline,
  downloadNote,
  getLocalPath,
  listLocalNotes,
  markVerified,
  removeNote,
  type LocalNote,
} from '../../lib/secureNotes';
import { findSection, getNotes, type StudyNote } from '../../services/content';

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Study notes for ONE section (e.g. CHE 001), read INSIDE the app.
 *
 * Tapping a note downloads it into the app's private storage (the CMS checks
 * premium first) and opens it in the secure reader — there is no web link to
 * copy or share. Downloaded notes open instantly and work offline for up to
 * 7 days between online checks (see lib/secureNotes.ts). If the phone is
 * offline, the notes already downloaded for this section are still listed.
 */
export default function SectionNotesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { isPremium } = usePremium();
  const { sectionId } = useLocalSearchParams<{ sectionId: string }>();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const found = findSection(subjects, sectionId);

  const { data: notes, loading, error, reload } = useAsync<StudyNote[]>(() => getNotes({ sectionId }), [sectionId]);

  const [local, setLocal] = useState<Record<string, LocalNote>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);

  const refreshLocal = useCallback(async () => {
    if (!user) return;
    const list = await listLocalNotes(user.id);
    setLocal(Object.fromEntries(list.map((n) => [n.noteId, n])));
  }, [user]);
  useEffect(() => {
    refreshLocal();
  }, [refreshLocal]);

  const openNote = async (note: StudyNote) => {
    if (!user || busy) return;
    if (!note.viewable) {
      Alert.alert('Not available in the app yet', 'This note is a Word file. Ask your admin to upload it as a PDF.');
      return;
    }
    if (note.locked) {
      // Access ended (or never existed): don't keep a stale copy around.
      if (local[note.id]) {
        await removeNote(user.id, note.id);
        refreshLocal();
      }
      router.push('/premium/upgrade');
      return;
    }

    setBusy(note.id);
    setProgress(0);
    try {
      const existing = await getLocalPath(user.id, note.id, note.updatedAt);
      if (existing) await markVerified(user.id, note.id);
      else await downloadNote(user.id, note, setProgress);
      await refreshLocal();
      router.push({ pathname: '/study-notes/read', params: { noteId: note.id, online: '1' } });
    } catch (e) {
      if (e instanceof ApiError && e.isPremiumRequired) router.push('/premium/upgrade');
      else Alert.alert('Could not open this note', errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const openOffline = (meta: LocalNote) => {
    const verdict = canOpenOffline(meta, isPremium);
    if (!verdict.ok) return Alert.alert("Can't open this note", verdict.reason);
    router.push({ pathname: '/study-notes/read', params: { noteId: meta.noteId } });
  };

  const confirmRemove = (noteId: string, title: string) => {
    if (!user) return;
    Alert.alert('Remove download?', `"${title}" will be deleted from this phone. You can download it again anytime.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await removeNote(user.id, noteId);
          refreshLocal();
        },
      },
    ]);
  };

  const title = found ? found.section.code : 'Study notes';
  // No connection (or the server is down): fall back to what is already on the phone for this section.
  const offlineNotes = Object.values(local).filter((n) => n.sectionId === sectionId);
  const offline = Boolean(error) && !notes;

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title={title} />

      {(loading || subjectsLoading) && !notes ? (
        <LoadingState />
      ) : offline && offlineNotes.length === 0 ? (
        <ErrorState message={error!} onRetry={reload} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.forest2} />}
        >
          {found && (
            <View style={{ marginBottom: 16 }}>
              <Text style={[styles.subject, { color: colors.inkSoft }]}>{found.subject.name}</Text>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>{found.section.title}</Text>
            </View>
          )}

          {offline && (
            <View style={styles.offlineBanner}>
              <WifiOff size={15} color="#854F0B" strokeWidth={2} />
              <Text style={styles.offlineText}>You&apos;re offline — showing notes saved on this phone.</Text>
            </View>
          )}

          <Text style={[styles.label, { color: colors.inkSoft }]}>NOTES</Text>

          {offline ? (
            <View style={{ gap: 10 }}>
              {offlineNotes.map((meta) => (
                <GlassSurface key={meta.noteId} borderRadius={18}>
                  <Pressable style={styles.row} onPress={() => openOffline(meta)}>
                    <View style={styles.icon}>
                      <FileText size={18} color="#173404" strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.noteTitle, { color: colors.ink }]} numberOfLines={2}>
                        {meta.title}
                      </Text>
                      <Text style={[styles.noteMeta, { color: colors.inkSoft }]}>PDF · {formatSize(meta.size)} · Downloaded</Text>
                    </View>
                    <ChevronRight size={16} color={colors.inkSoft} opacity={0.4} />
                  </Pressable>
                </GlassSurface>
              ))}
            </View>
          ) : !notes || notes.length === 0 ? (
            <EmptyState title="No notes yet" message="Notes for this section will appear here once they are published." />
          ) : (
            <View style={{ gap: 10 }}>
              {notes.map((note) => {
                const isDownloaded = Boolean(local[note.id]);
                const isBusy = busy === note.id;
                return (
                  <GlassSurface key={note.id} borderRadius={18}>
                    <View style={styles.row}>
                      <Pressable style={styles.rowMain} onPress={() => openNote(note)} disabled={Boolean(busy)} accessibilityLabel={`Open ${note.title}`}>
                        <View style={styles.icon}>
                          {note.locked ? <Lock size={18} color="#173404" /> : <FileText size={18} color="#173404" strokeWidth={2} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.noteTitle, { color: colors.ink }]} numberOfLines={2}>
                            {note.title}
                          </Text>
                          <Text style={[styles.noteMeta, { color: colors.inkSoft }]}>
                            {note.viewable ? 'PDF' : 'Not available in the app'} · {formatSize(note.fileSize)}
                            {isBusy ? ` · Downloading ${progress}%` : isDownloaded ? ' · Downloaded' : ''}
                          </Text>
                        </View>
                        {isBusy ? (
                          <ActivityIndicator size="small" color={colors.forest2} />
                        ) : isDownloaded ? (
                          <CheckCircle2 size={18} color={colors.forest1} strokeWidth={2} />
                        ) : note.locked || !note.viewable ? (
                          <ChevronRight size={16} color={colors.inkSoft} opacity={0.4} />
                        ) : (
                          <Download size={17} color={colors.inkSoft} strokeWidth={2} />
                        )}
                      </Pressable>
                      {isDownloaded && !isBusy && (
                        <Pressable onPress={() => confirmRemove(note.id, note.title)} hitSlop={10} accessibilityLabel="Remove download" style={styles.removeBtn}>
                          <Trash2 size={16} color={colors.inkSoft} strokeWidth={2} />
                        </Pressable>
                      )}
                    </View>
                  </GlassSurface>
                );
              })}
            </View>
          )}

          {found && found.section.topics.length > 0 && !offline && (
            <>
              <Text style={[styles.label, { color: colors.inkSoft, marginTop: 24 }]}>TOPICS IN THIS SECTION</Text>
              <GlassSurface borderRadius={18}>
                <View style={{ padding: 14, gap: 8 }}>
                  {found.section.topics.map((t) => (
                    <Text key={t.id} style={[styles.topic, { color: colors.ink }]}>
                      • {t.name}
                    </Text>
                  ))}
                </View>
              </GlassSurface>
            </>
          )}
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },
  subject: { fontSize: 12, fontFamily: 'Manrope_700Bold' },
  sectionTitle: { fontSize: 18, fontFamily: 'Manrope_800ExtraBold', marginTop: 2 },
  label: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.8, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(110,154,44,0.32)', alignItems: 'center', justifyContent: 'center' },
  noteTitle: { fontSize: 14, fontFamily: 'Manrope_700Bold' },
  noteMeta: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', marginTop: 2 },
  removeBtn: { padding: 6 },
  topic: { fontSize: 13.5, fontFamily: 'Manrope_600SemiBold' },
  offlineBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(250,199,117,0.3)', borderRadius: 12, padding: 11, marginBottom: 14 },
  offlineText: { flex: 1, fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: '#854F0B' },
});
