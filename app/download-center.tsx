import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Download, RefreshCw, Trash2, Lock, CheckCircle2, WifiOff } from 'lucide-react-native';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassSurface } from '../components/ui/GlassSurface';
import { GlassTopBar } from '../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../components/ui/StaticGlassTabBar';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState';
import { useTheme } from '../store/ThemeContext';
import { useAuth } from '../store/AuthContext';
import { useStudentProfile } from '../store/StudentProfileContext';
import { useSubjects } from '../hooks/useSubjects';
import { ApiError, errorMessage } from '../lib/api';
import { downloadPack, isPackUsable, listPacks, removePack, syncOfflinePacks, type PackMeta } from '../lib/offlinePacks';
import { downloadNote, getLocalPath, listLocalNotes, removeNote } from '../lib/secureNotes';
import { getNotes, resolveSubjects, type Section } from '../services/content';

const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/**
 * Download Center — choose what to keep on the phone.
 *
 * One download per SECTION: its questions (past + practice, with answers
 * and diagrams) and its study-note PDFs. Nothing downloads by itself, so
 * students spend data only when they choose to. When a section changes in
 * the CMS it shows "Update available"; if premium ends, downloads of
 * premium sections are removed the next time the phone is online.
 */
export default function DownloadCenterScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { subjectIds } = useStudentProfile();
  const { subjects, loading, error, reload } = useSubjects();
  const [packs, setPacks] = useState<Record<string, PackMeta>>({});
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [offline, setOffline] = useState(false);

  const refreshPacks = useCallback(async () => {
    if (!userId) return;
    const list = await listPacks(userId);
    setPacks(Object.fromEntries(list.map((p) => [p.sectionId, p])));
  }, [userId]);

  // Show what is on the phone, then ask the CMS what changed.
  useEffect(() => {
    if (!userId) return;
    refreshPacks();
    syncOfflinePacks(userId)
      .then((s) => setOffline(s.offline))
      .catch(() => {})
      .finally(refreshPacks);
  }, [userId, refreshPacks]);

  const shown = useMemo(() => {
    const mine = resolveSubjects(subjectIds, subjects);
    return mine.length > 0 ? mine : subjects;
  }, [subjects, subjectIds]);

  const setStatus = (sectionId: string, label: string | null) =>
    setBusy((prev) => {
      const next = { ...prev };
      if (label === null) delete next[sectionId];
      else next[sectionId] = label;
      return next;
    });

  const download = async (section: Section) => {
    if (!userId || busy[section.id]) return;
    setStatus(section.id, 'Downloading questions…');
    try {
      await downloadPack(userId, section.id, (done, total) => setStatus(section.id, total > 0 ? `Saving diagrams ${done}/${total}…` : 'Saving…'));
      await refreshPacks();

      // Study-note PDFs for the same section. A failed note doesn't undo the questions.
      setStatus(section.id, 'Downloading notes…');
      let failedNotes = 0;
      const notes = await getNotes({ sectionId: section.id }).catch(() => []);
      for (const note of notes.filter((n) => n.viewable && !n.locked)) {
        if (await getLocalPath(userId, note.id, note.updatedAt)) continue;
        try {
          await downloadNote(userId, note);
        } catch {
          failedNotes += 1;
        }
      }
      if (failedNotes > 0) Alert.alert('Some notes did not download', `${failedNotes} study note${failedNotes === 1 ? '' : 's'} could not be saved. Tap Update to try again.`);
    } catch (e) {
      if (e instanceof ApiError && e.isPremiumRequired) router.push('/premium/upgrade');
      else Alert.alert('Download failed', errorMessage(e));
    } finally {
      setStatus(section.id, null);
      refreshPacks();
    }
  };

  const remove = (section: Section) => {
    if (!userId) return;
    Alert.alert('Remove download?', `${section.code} will no longer be available offline. You can download it again any time.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await removePack(userId, section.id);
          for (const note of (await listLocalNotes(userId)).filter((n) => n.sectionId === section.id)) await removeNote(userId, note.noteId);
          refreshPacks();
        },
      },
    ]);
  };

  const outdated = shown.flatMap((s) => s.sections).filter((sec) => packs[sec.id]?.updateAvailable);
  const updateAll = async () => {
    for (const sec of outdated) await download(sec);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Download Center" />

      {loading && subjects.length === 0 ? (
        <LoadingState />
      ) : error && subjects.length === 0 ? (
        <ErrorState message={error} onRetry={reload} />
      ) : subjects.length === 0 ? (
        <EmptyState title="Nothing to download yet" />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.intro, { color: colors.inkSoft }]}>
            Save a section to study without internet — its questions with answers, diagrams and study notes. Downloads use your data only when you tap.
          </Text>

          {offline && (
            <View style={[styles.banner, { backgroundColor: colors.glassFillStrong }]}>
              <WifiOff size={14} color={colors.inkSoft} />
              <Text style={[styles.bannerText, { color: colors.inkSoft }]}>You're offline. Connect to download or update.</Text>
            </View>
          )}

          {outdated.length > 0 && (
            <Pressable style={[styles.updateAll, { backgroundColor: colors.lime }]} onPress={updateAll} disabled={Object.keys(busy).length > 0}>
              <RefreshCw size={16} color="#173404" strokeWidth={2.4} />
              <Text style={styles.updateAllLabel}>Update all · {outdated.length} section{outdated.length === 1 ? '' : 's'}</Text>
            </Pressable>
          )}

          {shown.map((subject) => (
            <View key={subject.id} style={{ marginTop: 22 }}>
              <Text style={[styles.subject, { color: colors.ink }]}>{subject.name}</Text>
              <View style={{ gap: 10 }}>
                {subject.sections.map((section) => {
                  const pack = packs[section.id];
                  const working = busy[section.id];
                  const expired = pack ? !isPackUsable(pack) : false;
                  const status = section.locked
                    ? 'Premium · unlock to download'
                    : working
                      ? working
                      : !pack
                        ? 'Not downloaded'
                        : pack.updateAvailable
                          ? `Update available · ${formatSize(pack.size)}`
                          : expired
                            ? 'Connect to the internet to renew offline access'
                            : `Downloaded · ${pack.questionCount} questions · ${formatSize(pack.size)}`;
                  return (
                    <GlassSurface key={section.id} borderRadius={18}>
                      <View style={styles.row}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.title, { color: colors.ink }]} numberOfLines={2}>
                            {section.code} · {section.title}
                          </Text>
                          <Text style={[styles.meta, { color: pack?.updateAvailable || expired ? colors.forest2 : colors.inkSoft }]}>{status}</Text>
                        </View>

                        {working ? (
                          <ActivityIndicator size="small" color={colors.forest2} />
                        ) : section.locked ? (
                          <Pressable onPress={() => router.push('/premium/upgrade')} hitSlop={8} accessibilityLabel="Unlock premium">
                            <Lock size={18} color={colors.inkSoft} />
                          </Pressable>
                        ) : !pack ? (
                          <Pressable style={[styles.btn, { backgroundColor: colors.lime }]} onPress={() => download(section)} accessibilityLabel={`Download ${section.code}`}>
                            <Download size={15} color="#173404" strokeWidth={2.4} />
                            <Text style={styles.btnLabel}>Download</Text>
                          </Pressable>
                        ) : (
                          <View style={styles.actions}>
                            {pack.updateAvailable ? (
                              <Pressable style={[styles.btn, { backgroundColor: colors.lime }]} onPress={() => download(section)}>
                                <RefreshCw size={15} color="#173404" strokeWidth={2.4} />
                                <Text style={styles.btnLabel}>Update</Text>
                              </Pressable>
                            ) : (
                              !expired && <CheckCircle2 size={18} color={colors.forest2} />
                            )}
                            <Pressable onPress={() => remove(section)} hitSlop={8} accessibilityLabel={`Remove ${section.code}`}>
                              <Trash2 size={17} color={colors.inkSoft} />
                            </Pressable>
                          </View>
                        )}
                      </View>
                    </GlassSurface>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 170 },
  intro: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', lineHeight: 18 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginTop: 14 },
  bannerText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold' },
  updateAll: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, paddingVertical: 13, marginTop: 14 },
  updateAllLabel: { color: '#173404', fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  subject: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  title: { fontSize: 13.5, fontFamily: 'Manrope_700Bold' },
  meta: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', marginTop: 3 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  btnLabel: { color: '#173404', fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold' },
});
