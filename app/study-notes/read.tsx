import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePreventScreenCapture } from 'expo-screen-capture';
import Pdf from 'react-native-pdf';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { Watermark } from '../../components/content/Watermark';
import { EmptyState } from '../../components/ui/AsyncState';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { usePremium } from '../../store/PremiumContext';
import { canOpenOffline, getLocalPath, type LocalNote } from '../../lib/secureNotes';

/**
 * The in-app study-note reader. It opens a PDF from the app's private
 * storage — there is no link, no share button and no export. Screenshots and
 * screen recording are blocked here (and across the whole app), and the
 * student's email is tiled faintly over the pages.
 *
 * Access is decided by the notes list before this screen opens (online) or by
 * `canOpenOffline` (offline); it is checked again here so deep links and
 * stale screens can't bypass it.
 */
export default function SecureNoteReaderScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, email } = useAuth();
  const { isPremium } = usePremium();
  const { noteId, online } = useLocalSearchParams<{ noteId: string; online?: string }>();

  // Belt and braces: the whole app already blocks capture; this keeps the reader protected on its own.
  usePreventScreenCapture('secure-note-reader');

  const [state, setState] = useState<
    { status: 'loading' } | { status: 'blocked'; reason: string } | { status: 'ready'; uri: string; meta: LocalNote } | { status: 'missing' }
  >({ status: 'loading' });
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user || !noteId) return setState({ status: 'missing' });
      const local = await getLocalPath(user.id, noteId);
      if (cancelled) return;
      if (!local) return setState({ status: 'missing' });
      // Opened straight after an online verification (online=1)? Otherwise apply the offline rules.
      if (online !== '1') {
        const verdict = canOpenOffline(local.meta, isPremium);
        if (!verdict.ok) return setState({ status: 'blocked', reason: verdict.reason });
      }
      setState({ status: 'ready', uri: local.uri, meta: local.meta });
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, noteId, online, isPremium]);

  const title = state.status === 'ready' ? state.meta.title : 'Study note';

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassTopBar title={title} />

      {state.status === 'loading' ? (
        <View style={{ padding: 20 }}>
          <SkeletonCard height={420} />
        </View>
      ) : state.status === 'blocked' ? (
        <EmptyState title="Can't open this note" message={state.reason} />
      ) : state.status === 'missing' ? (
        <EmptyState title="This note isn't downloaded" message="Go back and open it from the section's notes to download it again." />
      ) : renderError ? (
        <EmptyState title="Couldn't display this note" message={renderError} />
      ) : (
        <View style={styles.reader}>
          <Pdf
            source={{ uri: state.uri }}
            style={styles.pdf}
            trustAllCerts={false}
            enableDoubleTapZoom
            onLoadComplete={(n) => setPages(n)}
            onPageChanged={(p) => setPage(p)}
            onError={() => setRenderError('The file may be damaged. Remove the download and download it again.')}
            renderActivityIndicator={() => <SkeletonCard height={420} />}
          />
          <Watermark label={`${email ?? 'THEOREM'} · THEOREM`} />
          {pages > 0 && (
            <View style={styles.pagePill} pointerEvents="none">
              <Text style={styles.pageText}>
                {page} / {pages}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  reader: { flex: 1 },
  pdf: { flex: 1, backgroundColor: 'transparent' },
  pagePill: { position: 'absolute', bottom: 22, alignSelf: 'center', backgroundColor: 'rgba(18,20,15,0.72)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 },
  pageText: { color: '#fff', fontSize: 12.5, fontFamily: 'Manrope_700Bold' },
});
