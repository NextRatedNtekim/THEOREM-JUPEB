/**
 * Secure study notes — the download manager.
 *
 * Notes are PDFs that live in the app's PRIVATE storage and are shown only
 * by the in-app reader. There is no link to copy, no share/export, and
 * (together with the app-wide screenshot block) nothing to screenshot.
 *
 *  - Downloading asks the CMS for a 60-second link, uses it once inside this
 *    file, and discards it. The student never sees it.
 *  - Files go in `documentDirectory/secure-notes/<userId>/`, which other apps
 *    cannot read, and are removed on sign-out.
 *  - Premium is re-checked, not just at download: when online, every open is
 *    checked against the CMS; offline, a downloaded note opens only if it was
 *    verified within the last 7 days AND the account is still entitled to its
 *    section. So paying for one month and keeping every note forever doesn't work.
 */
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getNoteDownloadInfo, type StudyNote } from '../services/content';

const ROOT = `${FileSystem.documentDirectory ?? ''}secure-notes/`;
const META_PREFIX = 'theorem:secure-notes:';
/** How long a downloaded note may be opened offline before the app must re-verify access online. */
export const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export type LocalNote = {
  noteId: string;
  sectionId: string;
  subjectId: string;
  title: string;
  /** The note's server `updatedAt` at download time — a different value means the note was replaced. */
  updatedAt: string;
  size: number;
  /** The section was Premium when downloaded (so premium is needed to open it offline). */
  requiresPremium: boolean;
  downloadedAt: number;
  /** Last time the CMS confirmed this student may read it. */
  verifiedAt: number;
};

const dirFor = (userId: string) => `${ROOT}${userId}/`;
const fileFor = (userId: string, noteId: string) => `${dirFor(userId)}${noteId}.pdf`;
const metaKey = (userId: string) => `${META_PREFIX}${userId}`;

async function readMeta(userId: string): Promise<Record<string, LocalNote>> {
  try {
    const raw = await AsyncStorage.getItem(metaKey(userId));
    return raw ? (JSON.parse(raw) as Record<string, LocalNote>) : {};
  } catch {
    return {};
  }
}
const writeMeta = (userId: string, meta: Record<string, LocalNote>) => AsyncStorage.setItem(metaKey(userId), JSON.stringify(meta));

/** Everything this student has downloaded (used to show "Downloaded" and to list notes offline). */
export async function listLocalNotes(userId: string): Promise<LocalNote[]> {
  const meta = await readMeta(userId);
  const out: LocalNote[] = [];
  for (const note of Object.values(meta)) {
    const info = await FileSystem.getInfoAsync(fileFor(userId, note.noteId));
    if (info.exists) out.push(note);
  }
  return out;
}

/** The on-device path of a downloaded note, or null if it isn't (or is out of date). */
export async function getLocalPath(userId: string, noteId: string, expectedUpdatedAt?: string): Promise<{ uri: string; meta: LocalNote } | null> {
  const meta = (await readMeta(userId))[noteId];
  if (!meta) return null;
  const uri = fileFor(userId, noteId);
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) return null;
  // The admin replaced the file: the old copy is stale.
  if (expectedUpdatedAt && meta.updatedAt !== expectedUpdatedAt) {
    await removeNote(userId, noteId);
    return null;
  }
  return { uri, meta };
}

/** Records that the CMS just confirmed access, resetting the offline grace period. */
export async function markVerified(userId: string, noteId: string) {
  const all = await readMeta(userId);
  if (!all[noteId]) return;
  all[noteId] = { ...all[noteId], verifiedAt: Date.now() };
  await writeMeta(userId, all);
}

/** May this downloaded note be opened while OFFLINE? */
export function canOpenOffline(meta: LocalNote, hasPremium: boolean): { ok: true } | { ok: false; reason: string } {
  if (Date.now() - meta.verifiedAt > OFFLINE_GRACE_MS) {
    return { ok: false, reason: 'Connect to the internet once to confirm your access to this note.' };
  }
  if (meta.requiresPremium && !hasPremium) {
    return { ok: false, reason: 'This note is part of a Premium section. Renew Premium to read it.' };
  }
  return { ok: true };
}

async function looksLikePdf(uri: string): Promise<boolean> {
  try {
    // "%PDF-" in base64 starts with "JVBERi0". Catches an error page saved by mistake.
    const head = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64, position: 0, length: 6 });
    return head.startsWith('JVBERi');
  } catch {
    return false;
  }
}

/** Downloads a note into private storage. Throws ApiError (403 PREMIUM_REQUIRED, 415 NOT_VIEWABLE, offline…) or Error. */
export async function downloadNote(userId: string, note: StudyNote, onProgress?: (percent: number) => void): Promise<string> {
  const info = await getNoteDownloadInfo(note.id); // the CMS re-checks premium here
  await FileSystem.makeDirectoryAsync(dirFor(userId), { intermediates: true });

  const finalUri = fileFor(userId, note.id);
  const tempUri = `${finalUri}.part`;
  await FileSystem.deleteAsync(tempUri, { idempotent: true });

  const task = FileSystem.createDownloadResumable(info.url, tempUri, {}, (p) => {
    if (p.totalBytesExpectedToWrite > 0) onProgress?.(Math.round((p.totalBytesWritten / p.totalBytesExpectedToWrite) * 100));
  });
  const result = await task.downloadAsync();
  if (!result || result.status !== 200) {
    await FileSystem.deleteAsync(tempUri, { idempotent: true });
    throw new Error('The download did not finish. Check your connection and try again.');
  }
  if (!(await looksLikePdf(tempUri))) {
    await FileSystem.deleteAsync(tempUri, { idempotent: true });
    throw new Error('The downloaded file was not a valid PDF. Please try again.');
  }

  await FileSystem.deleteAsync(finalUri, { idempotent: true });
  await FileSystem.moveAsync({ from: tempUri, to: finalUri });

  const all = await readMeta(userId);
  all[note.id] = {
    noteId: note.id,
    sectionId: note.sectionId,
    subjectId: note.subjectId,
    title: note.title,
    updatedAt: info.updatedAt,
    size: note.fileSize,
    requiresPremium: note.isPremium,
    downloadedAt: Date.now(),
    verifiedAt: Date.now(),
  };
  await writeMeta(userId, all);
  return finalUri;
}

export async function removeNote(userId: string, noteId: string) {
  await FileSystem.deleteAsync(fileFor(userId, noteId), { idempotent: true });
  const all = await readMeta(userId);
  delete all[noteId];
  await writeMeta(userId, all);
}

/** Removes EVERY downloaded note for every account on this device. Called on sign-out and account deletion. */
export async function clearAllSecureNotes() {
  try {
    await FileSystem.deleteAsync(ROOT, { idempotent: true });
    const keys = await AsyncStorage.getAllKeys();
    const mine = keys.filter((k) => k.startsWith(META_PREFIX));
    if (mine.length > 0) await AsyncStorage.multiRemove(mine);
  } catch {
    // Best effort: never block signing out.
  }
}
