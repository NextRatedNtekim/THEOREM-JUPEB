/**
 * Study streak, computed from REAL activity: the days on which the student
 * submitted at least one CBT (from the CMS history). Nothing is stored or
 * invented — it can't drift from the truth.
 *
 *  - `streak`     consecutive days with activity, counting back from today
 *                 (or from yesterday if today isn't done yet — the streak is
 *                 still alive until the day ends).
 *  - `todayDone`  at least one submitted CBT today.
 *  - `weekActive` how many of the last 7 days (incl. today) had activity.
 * Days follow the phone's local time zone.
 */
export const dayKey = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export function computeStreak(timestamps: number[], now: number = Date.now()) {
  const days = new Set(timestamps.map(dayKey));
  const todayDone = days.has(dayKey(now));

  const cursor = new Date(now);
  if (!todayDone) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  let weekActive = 0;
  const day = new Date(now);
  for (let i = 0; i < 7; i++) {
    if (days.has(dayKey(day.getTime()))) weekActive++;
    day.setDate(day.getDate() - 1);
  }
  return { streak, todayDone, weekActive };
}
