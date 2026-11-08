/**
 * Practice finished offline → uploaded later.
 *
 * An offline practice session is graded on the phone so the student sees
 * a result immediately, then queued here. When the phone is online again
 * the queue is uploaded to the CMS, which re-grades every answer itself
 * (the phone's score is never sent or trusted) and records the attempt, so
 * it appears in History and Analytics like any other.
 *
 * Each attempt has its own `clientId`, so an upload that is retried after a
 * dropped connection can never be counted twice.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch, ApiError } from './api';
import type { Letter } from '../services/exams';

const KEY_PREFIX = 'theorem:offline-attempts:';
const keyFor = (userId: string) => `${KEY_PREFIX}${userId}`;

export type QueuedAttempt = {
  clientId: string;
  /** SUBJECT (default) = one subject; MIXED = several (a Practice CBT). */
  mode?: 'SUBJECT' | 'MIXED';
  subjectId?: string;
  subjectIds?: string[];
  /** Practice CBT's time limit; left off for untimed Library practice. */
  timeLimitSeconds?: number;
  sectionId?: string;
  topicId?: string;
  startedAt: string;
  submittedAt: string;
  answers: { questionId: string; selectedOption: Letter | null }[];
};

async function read(userId: string): Promise<QueuedAttempt[]> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    return raw ? (JSON.parse(raw) as QueuedAttempt[]) : [];
  } catch {
    return [];
  }
}
const write = (userId: string, list: QueuedAttempt[]) =>
  list.length === 0 ? AsyncStorage.removeItem(keyFor(userId)) : AsyncStorage.setItem(keyFor(userId), JSON.stringify(list));

/** RFC4122 v4 id, enough for an idempotency key (the server only checks the format). */
export function newClientId(): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else if (i === 19) out += hex[(Math.random() * 4) | 8];
    else out += hex[(Math.random() * 16) | 0];
  }
  return out;
}

export async function enqueueAttempt(userId: string, attempt: QueuedAttempt) {
  const list = await read(userId);
  if (!list.some((a) => a.clientId === attempt.clientId)) list.push(attempt);
  await write(userId, list);
}

export async function queuedAttemptCount(userId: string): Promise<number> {
  return (await read(userId)).length;
}

export type FlushSummary = { synced: number; discarded: number; remaining: number };

let flushing = false;

/**
 * Uploads queued attempts oldest-first. Stops at the first connection
 * problem and keeps the rest for next time. An attempt the server
 * definitively refuses (its questions no longer exist, bad data) is
 * dropped so one bad item can never block the queue.
 */
export async function flushOfflineAttempts(userId: string): Promise<FlushSummary> {
  const summary: FlushSummary = { synced: 0, discarded: 0, remaining: 0 };
  if (flushing) return { ...summary, remaining: await queuedAttemptCount(userId) };
  flushing = true;
  try {
    let list = await read(userId);
    while (list.length > 0) {
      const next = list[0];
      try {
        await apiFetch('/api/mobile/exams/import', { method: 'POST', body: JSON.stringify(next) });
        summary.synced += 1;
      } catch (e) {
        const transient = e instanceof ApiError && (e.isOffline || e.status === 429 || e.status >= 500 || e.status === 401);
        if (transient) break; // try again later
        summary.discarded += 1; // refused for good (400/403/404/422)
      }
      list = list.slice(1);
      await write(userId, list);
    }
    summary.remaining = list.length;
    return summary;
  } finally {
    flushing = false;
  }
}

/** Wipes every account's queue on this device (sign-out / account deletion). */
export async function clearOfflineAttempts() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const mine = keys.filter((k) => k.startsWith(KEY_PREFIX));
    if (mine.length > 0) await AsyncStorage.multiRemove(mine);
  } catch {
    // Best effort: never block signing out.
  }
}
