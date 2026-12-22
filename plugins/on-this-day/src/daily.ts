// Daily notes: titles that are dates. Arkenda names a daily note with one of these formats (Settings ▸ Daily notes ▸
// Title format, `YYYYMMDD` by default); none has a `/` because a title becomes a file name.
import { type Ymd, keyOf, parseKey } from './dates';

export const DAILY_FORMATS = ['YYYYMMDD', 'YYYY-MM-DD', 'DD-MM-YYYY', 'MM-DD-YYYY', 'DD.MM.YYYY', 'YYYY.MM.DD'] as const;
export type DailyFormat = (typeof DAILY_FORMATS)[number];
export const DEFAULT_DAILY_FORMAT: DailyFormat = 'YYYYMMDD';

export const isDailyFormat = (value: unknown): value is DailyFormat =>
  typeof value === 'string' && (DAILY_FORMATS as readonly string[]).includes(value);

const pad = (n: number, length = 2) => String(n).padStart(length, '0');

/** The title of the daily note of `day` (a `YYYY-MM-DD` key) in `format`, or `null` for a key that is not a day. */
export function dailyTitle(day: string, format: DailyFormat): string | null {
  const date: Ymd | null = parseKey(day);
  if (!date) return null;
  const parts: Record<string, string> = { YYYY: pad(date.y, 4), MM: pad(date.m), DD: pad(date.d) };
  return format.replace(/YYYY|MM|DD/g, (token) => parts[token] ?? token);
}

/** The day a title names in `format` as a `YYYY-MM-DD` key, or `null` when it is not exactly a real date of that shape. */
export function parseDailyTitle(title: string, format: DailyFormat): string | null {
  const tokens = format.match(/YYYY|MM|DD/g) ?? [];
  const pattern = new RegExp(
    `^${format.replace(/[.]/g, '\\.').replace(/YYYY/, '(\\d{4})').replace(/MM/, '(\\d{2})').replace(/DD/, '(\\d{2})')}$`,
  );
  const match = pattern.exec(title.trim());
  if (!match) return null;
  const found: Record<string, number> = {};
  tokens.forEach((token, index) => {
    found[token] = Number(match[index + 1]);
  });
  const key = keyOf({ y: found['YYYY'] ?? 0, m: found['MM'] ?? 0, d: found['DD'] ?? 0 });
  return parseKey(key) ? key : null;
}
