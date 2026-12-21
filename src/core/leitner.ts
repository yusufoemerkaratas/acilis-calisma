/** Days until the next review for boxes 1–5. */
export const INTERVALS = [1, 2, 4, 8, 16];
export const LEARNED_BOX = 5;

export interface LineProgress {
  box: number;
  /** Next review date, YYYY-MM-DD (local time). */
  due: string;
  lastPlayed: string;
  lastPerfect: boolean;
}

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

/** Perfect run: one box up (max 5). Any mistake: back to box 1. */
export function applyResult(prev: LineProgress | undefined, perfect: boolean, today: Date): LineProgress {
  const box = perfect ? Math.min((prev?.box ?? 0) + 1, LEARNED_BOX) : 1;
  return {
    box,
    due: dateKey(addDays(today, INTERVALS[box - 1])),
    lastPlayed: dateKey(today),
    lastPerfect: perfect,
  };
}

export function isDue(p: LineProgress | undefined, today: Date): boolean {
  return !!p && p.due <= dateKey(today);
}

export function isLearned(p: LineProgress | undefined): boolean {
  return !!p && p.box >= LEARNED_BOX;
}
