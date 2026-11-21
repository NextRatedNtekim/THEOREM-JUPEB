/**
 * Offline packs — questions you can study with no connection.
 *
 * One pack = one SECTION: its topics, every published question (past and
 * practice, objective and theory) with answers + explanations, and the
 * diagrams, all saved in the app's private storage. Study-note PDFs are
 * handled separately by lib/secureNotes.ts.
 *
 *  - Downloading is explicit (Download Center). Nothing is fetched in
 *    the background, because mobile data is the student's money.
 *  - The CMS enforces premium when the pack is downloaded.
 *  - Updates: `syncOfflinePacks` asks the CMS (one tiny request) whether
 *    each downloaded section changed or got locked. Changed → "Update
 *    available" (the student chooses when to spend data). Locked (premium
 *    ended) → the pack is removed.
 *  - Offline, a pack opens only if it was verified online within the last
 *    7 days — the same rule as downloaded notes — so paying for one month
 *    and keeping the content forever doesn't work.
 *  - Everything is per account and wiped on sign-out.
 */
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch, ApiError } from './api';
import { supabase } from './supabase';
import { OFFLINE_GRACE_MS } from '../constants/offline';
import type { ImageSlot, QuestionQuery } from '../services/content';

const ROOT = `${FileSystem.documentDirectory ?? ''}offline-packs/`;
const META_PREFIX = 'theorem:offline-packs:';

// ───────────── Types ─────────────

/** `slot` uses the same fixed list as the live questions API, so pack questions drop straight into the question screens. */
export type PackImage = { id: string; slot: ImageSlot; url: string; fileName: string; position: number };

/** A question as stored in a pack — the same raw shape the questions API returns, plus answers. */
export type PackQuestion = {
  id: string;
  subjectId: string;
  topicId: string;
  sectionId: string;
  kind: 'PAST' | 'PRACTICE';
  type: 'MCQ' | 'THEORY';
  year: number | null;
  questionNumber: string | null;
  text: string;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  correctOption: 'A' | 'B' | 'C' | 'D' | null;
  explanation: string | null;
  modelAnswer: string | null;
  images: PackImage[];
};

type Bundle = {
  sectionId: string;
  subjectId: string;
  isPremium: boolean;
  version: string;
  generatedAt: string;
  topics: { id: string; name: string; slug: string; number: number | null }[];
  questions: PackQuestion[];
};

export type PackMeta = {
  sectionId: string;
  subjectId: string;
  version: string;
  questionCount: number;
  /** Bytes on disk (questions + diagrams). */
  size: number;
  requiresPremium: boolean;
  downloadedAt: number;
  /** Last time the CMS confirmed this student may still use it. */
  verifiedAt: number;
  /** The CMS has a newer version than the one on the device. */
  updateAvailable: boolean;
};

// ───────────── Paths + metadata ─────────────

const dirFor = (userId: string, sectionId: string) => `${ROOT}${userId}/${sectionId}/`;
const metaKey = (userId: string) => `${META_PREFIX}${userId}`;

async function readMeta(userId: string): Promise<Record<string, PackMeta>> {
  try {
    const raw = await AsyncStorage.getItem(metaKey(userId));
    return raw ? (JSON.parse(raw) as Record<string, PackMeta>) : {};
  } catch {
    return {};
  }
}
const writeMeta = (userId: string, meta: Record<string, PackMeta>) => AsyncStorage.setItem(metaKey(userId), JSON.stringify(meta));

/** The signed-in account, read from the locally stored session (works offline). */
export async function currentUserId(): Promise<string | null> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** True while the pack may be opened offline (verified online recently enough). */
export function isPackUsable(meta: PackMeta, now = Date.now()): boolean {
  return now - meta.verifiedAt <= OFFLINE_GRACE_MS;
}

/** Everything downloaded for this account, including packs whose offline grace has lapsed. */
export async function listPacks(userId: string): Promise<PackMeta[]> {
  const meta = await readMeta(userId);
  const out: PackMeta[] = [];
  for (const m of Object.values(meta)) {
    const info = await FileSystem.getInfoAsync(`${dirFor(userId, m.sectionId)}pack.json`);
    if (info.exists) out.push(m);
  }
  return out;
}

// ───────────── Download / remove ─────────────

async function fileSize(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  return info.exists && 'size' in info && typeof info.size === 'number' ? info.size : 0;
}

function extensionOf(fileName: string): string {
  const m = /\.([a-zA-Z0-9]{2,5})$/.exec(fileName);
  return m ? m[1].toLowerCase() : 'png';
}

/** Runs `worker` over `items`, a few at a time. */
async function pool<T>(items: T[], limit: number, worker: (item: T) => Promise<void>) {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await worker(item);
    }
  });
  await Promise.all(runners);
}

/**
 * Downloads (or updates) one section. Throws ApiError (403 PREMIUM_REQUIRED,
 * offline, …) or Error. The old copy is replaced only after the new one is
 * complete, so a dropped connection never leaves a half-pack behind.
 */
export async function downloadPack(userId: string, sectionId: string, onProgress?: (done: number, total: number) => void): Promise<PackMeta> {
  const bundle = await apiFetch<Bundle>(`/api/mobile/offline/sections/${sectionId}`);

  const finalDir = dirFor(userId, sectionId);
  const tempDir = `${ROOT}${userId}/${sectionId}.tmp/`;
  await FileSystem.deleteAsync(tempDir, { idempotent: true });
  await FileSystem.makeDirectoryAsync(`${tempDir}img/`, { intermediates: true });

  // Diagrams: unique by id. Their signed URLs last an hour — save them now.
  const unique = new Map<string, PackImage>();
  for (const q of bundle.questions) for (const img of q.images) unique.set(img.id, img);
  const images = [...unique.values()];
  let done = 0;
  onProgress?.(0, images.length);
  let imageBytes = 0;

  await pool(images, 4, async (img) => {
    const name = `${img.id}.${extensionOf(img.fileName)}`;
    const res = await FileSystem.downloadAsync(img.url, `${tempDir}img/${name}`);
    if (res.status !== 200) throw new Error('A diagram did not download. Check your connection and try again.');
    imageBytes += await fileSize(res.uri);
    done += 1;
    onProgress?.(done, images.length);
  });

  // Point every image at its final on-device file.
  for (const q of bundle.questions) {
    q.images = q.images.map((img) => ({ ...img, url: `${finalDir}img/${img.id}.${extensionOf(img.fileName)}` }));
  }
  const json = JSON.stringify(bundle);
  await FileSystem.writeAsStringAsync(`${tempDir}pack.json`, json);

  await FileSystem.deleteAsync(finalDir, { idempotent: true });
  await FileSystem.moveAsync({ from: tempDir, to: finalDir });
  packCache.delete(`${userId}:${sectionId}`);

  const now = Date.now();
  const meta: PackMeta = {
    sectionId,
    subjectId: bundle.subjectId,
    version: bundle.version,
    questionCount: bundle.questions.length,
    size: json.length + imageBytes,
    requiresPremium: bundle.isPremium,
    downloadedAt: now,
    verifiedAt: now,
    updateAvailable: false,
  };
  const all = await readMeta(userId);
  all[sectionId] = meta;
  await writeMeta(userId, all);
  return meta;
}

export async function removePack(userId: string, sectionId: string) {
  await FileSystem.deleteAsync(dirFor(userId, sectionId), { idempotent: true });
  packCache.delete(`${userId}:${sectionId}`);
  const all = await readMeta(userId);
  delete all[sectionId];
  await writeMeta(userId, all);
}

/** Removes EVERY pack for every account on this device. Called on sign-out and account deletion. */
export async function clearAllOfflinePacks() {
  try {
    packCache.clear();
    await FileSystem.deleteAsync(ROOT, { idempotent: true });
    const keys = await AsyncStorage.getAllKeys();
    const mine = keys.filter((k) => k.startsWith(META_PREFIX));
    if (mine.length > 0) await AsyncStorage.multiRemove(mine);
  } catch {
    // Best effort: never block signing out.
  }
}

// ───────────── Staying in step with the CMS ─────────────

export type SyncSummary = { offline: boolean; removed: string[]; updatesAvailable: string[] };

/**
 * One tiny request: for each downloaded section, is it still allowed and
 * is there a newer version? Renews the offline grace for every section the
 * CMS still allows. Never downloads anything by itself.
 */
export async function syncOfflinePacks(userId: string): Promise<SyncSummary> {
  const summary: SyncSummary = { offline: false, removed: [], updatesAvailable: [] };
  const all = await readMeta(userId);
  const ids = Object.keys(all);
  if (ids.length === 0) return summary;

  let manifest: { sections: { sectionId: string; exists: boolean; locked: boolean; version: string | null }[] };
  try {
    manifest = await apiFetch(`/api/mobile/offline/manifest?sectionIds=${ids.join(',')}`);
  } catch (e) {
    if (e instanceof ApiError && (e.isOffline || e.status >= 500)) return { ...summary, offline: true };
    throw e;
  }

  const now = Date.now();
  for (const s of manifest.sections) {
    const meta = all[s.sectionId];
    if (!meta) continue;
    if (!s.exists || s.locked) {
      await removePack(userId, s.sectionId);
      summary.removed.push(s.sectionId);
      delete all[s.sectionId];
      continue;
    }
    meta.verifiedAt = now;
    meta.updateAvailable = s.version !== meta.version;
    if (meta.updateAvailable) summary.updatesAvailable.push(s.sectionId);
  }
  // removePack rewrote the metadata; merge our renewals on top of what is left.
  const current = await readMeta(userId);
  for (const [id, meta] of Object.entries(all)) if (current[id]) current[id] = meta;
  await writeMeta(userId, current);
  return summary;
}

// ───────────── Reading from packs (offline fallback) ─────────────

const packCache = new Map<string, Bundle>();

async function loadBundle(userId: string, sectionId: string): Promise<Bundle | null> {
  const key = `${userId}:${sectionId}`;
  const hit = packCache.get(key);
  if (hit) return hit;
  try {
    const raw = await FileSystem.readAsStringAsync(`${dirFor(userId, sectionId)}pack.json`);
    const bundle = JSON.parse(raw) as Bundle;
    packCache.set(key, bundle);
    return bundle;
  } catch {
    return null;
  }
}

/** Every question from the packs that may be opened offline, optionally limited to some sections/subjects. */
async function usableQuestions(filter: { sectionId?: string; subjectId?: string }): Promise<PackQuestion[]> {
  const userId = await currentUserId();
  if (!userId) return [];
  const metas = (await listPacks(userId)).filter(
    (m) => isPackUsable(m) && (!filter.sectionId || m.sectionId === filter.sectionId) && (!filter.subjectId || m.subjectId === filter.subjectId)
  );
  const out: PackQuestion[] = [];
  for (const m of metas) {
    const bundle = await loadBundle(userId, m.sectionId);
    if (bundle) out.push(...bundle.questions);
  }
  return out;
}

const compareQuestionNumbers = (a: string | null, b: string | null) => (a ?? '').localeCompare(b ?? '', undefined, { numeric: true, sensitivity: 'base' });

/** True when at least one usable pack exists on this device. */
export async function hasUsablePacks(): Promise<boolean> {
  const userId = await currentUserId();
  if (!userId) return false;
  return (await listPacks(userId)).some((m) => isPackUsable(m));
}

/** Same filtering and ordering as the online questions endpoint. Answers are included here; the caller decides what to show. */
export async function readPackQuestions(query: QuestionQuery): Promise<PackQuestion[]> {
  const all = await usableQuestions({ sectionId: query.sectionId, subjectId: query.subjectId });
  const type = query.type === 'all' ? undefined : (query.type ?? 'MCQ');
  return all
    .filter((q) => q.kind === query.kind && (!type || q.type === type) && (!query.topicId || q.topicId === query.topicId) && (query.kind !== 'PAST' || !query.year || q.year === query.year))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || compareQuestionNumbers(a.questionNumber, b.questionNumber));
}

export async function readPackQuestionsByIds(ids: string[]): Promise<PackQuestion[]> {
  const wanted = new Set(ids);
  return (await usableQuestions({})).filter((q) => wanted.has(q.id));
}

/** Past-paper years available offline for a subject. */
export async function readPackPastYears(subjectId: string): Promise<{ year: number; count: number; lockedCount: number }[]> {
  const counts = new Map<number, number>();
  for (const q of await usableQuestions({ subjectId })) {
    if (q.kind === 'PAST' && q.type === 'MCQ' && q.year !== null) counts.set(q.year, (counts.get(q.year) ?? 0) + 1);
  }
  return [...counts.entries()].map(([year, count]) => ({ year, count, lockedCount: 0 })).sort((a, b) => b.year - a.year);
}

/** Objective practice questions (with answers) for an offline practice session. */
export async function readPackPracticeMcq(scope: { sectionId?: string; subjectIds: string[]; topicId?: string }): Promise<PackQuestion[]> {
  const wanted = new Set(scope.subjectIds);
  return (await usableQuestions({ sectionId: scope.sectionId })).filter(
    (q) =>
      wanted.has(q.subjectId) &&
      q.kind === 'PRACTICE' &&
      q.type === 'MCQ' &&
      q.correctOption &&
      (!scope.topicId || q.topicId === scope.topicId)
  );
}
