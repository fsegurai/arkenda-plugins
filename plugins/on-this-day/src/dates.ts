// Pure calendar logic: no API, no clock. Days are `YYYY-MM-DD` keys, so two days compare as strings.

export interface Ymd {
  readonly y: number;
  readonly m: number;
  readonly d: number;
}

const pad = (n: number, length = 2) => String(n).padStart(length, '0');

export const keyOf = ({ y, m, d }: Ymd): string => `${pad(y, 4)}-${pad(m)}-${pad(d)}`;

export const isLeapYear = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysInMonth(y: number, m: number): number {
  return m === 2 ? (isLeapYear(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
}

/** `date` moved by `delta` days in the real calendar (months and years roll over). */
export function shiftDay(date: Ymd, delta: number): Ymd {
  const moved = new Date(Date.UTC(date.y, date.m - 1, date.d + delta));
  return { y: moved.getUTCFullYear(), m: moved.getUTCMonth() + 1, d: moved.getUTCDate() };
}

/** A real day of the calendar from a key, or `null` (`2025-02-30`, `nonsense`). */
export function parseKey(key: string): Ymd | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) ? { y, m, d } : null;
}

/** The local day of a timestamp (the one the person lived it on), or `null` when it is not a date. */
export function localKey(timestamp: string): string | null {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return keyOf({ y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() });
}

/**
 * The days of `year` that count as "this day" for `today`: its month and day, and `radius` days either side, in the
 * real calendar of `year` (so a window at the start of January reaches back into December of the year before).
 *
 * 29 February: a leap day has no counterpart in a year without one, so in such a year it is read as 28 February. The
 * other way round, a leap year's 29 February has no counterpart today when today is a 28 February of a year without
 * one, so that 28 February also takes the 29th of a leap `year`. Every leap day therefore comes up once a year.
 */
export function targetDays(today: Ymd, year: number, radius: number): string[] {
  const base: Ymd =
    today.m === 2 && today.d === 29 && !isLeapYear(year) ? { y: year, m: 2, d: 28 } : { y: year, m: today.m, d: today.d };
  const keys = new Set<string>();
  for (let delta = -radius; delta <= radius; delta++) keys.add(keyOf(shiftDay(base, delta)));
  if (today.m === 2 && today.d === 28 && !isLeapYear(today.y) && isLeapYear(year)) keys.add(`${pad(year, 4)}-02-29`);
  return [...keys].sort();
}
