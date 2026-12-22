// Pure selection: which notes belong to the day, and how they group. No API calls here.
import { type DailyFormat, parseDailyTitle } from './daily';
import { localKey } from './dates';

/** A note as the app's note list gives it (no body). */
export interface NoteRef {
  readonly id: string;
  readonly title: string;
  readonly createdAt: string;
}

/** A note that falls on one of the days, dated by its daily-note title or else by its `created` date. */
export interface Entry {
  readonly id: string;
  readonly title: string;
  /** The day it counts for, `YYYY-MM-DD`. */
  readonly day: string;
  readonly daily: boolean;
}

export interface YearGroup {
  readonly year: number;
  readonly yearsAgo: number;
  readonly items: readonly Entry[];
  /** Notes of this year beyond the per-year limit. */
  readonly hidden: number;
}

export interface MatchOptions {
  readonly includeDaily: boolean;
  readonly format: DailyFormat;
}

/**
 * The notes of `notes` that fall on one of `days`. A note whose title is a date in the daily-note format is a daily note:
 * it counts for the day in its title (never its `created` date) and is left out when daily notes are off. Any other
 * note counts for its `created` day.
 */
export function matchNotes(notes: readonly NoteRef[], days: ReadonlySet<string>, options: MatchOptions): Entry[] {
  const found: Entry[] = [];
  for (const note of notes) {
    const titled = parseDailyTitle(note.title, options.format);
    if (titled !== null) {
      if (options.includeDaily && days.has(titled)) found.push({ id: note.id, title: note.title, day: titled, daily: true });
      continue;
    }
    const day = localKey(note.createdAt);
    if (day !== null && days.has(day)) found.push({ id: note.id, title: note.title, day, daily: false });
  }
  return found;
}

/**
 * Groups entries by the year of their day, newest year first, the most recent day first within a year (then by title),
 * at most `perYear` of each. Entries of `thisYear` or later are dropped; a note found twice is kept once.
 */
export function groupByYear(entries: readonly Entry[], thisYear: number, perYear: number): YearGroup[] {
  const seen = new Set<string>();
  const byYear = new Map<number, Entry[]>();
  for (const entry of entries) {
    const year = Number(entry.day.slice(0, 4));
    if (!(year < thisYear) || seen.has(entry.id)) continue;
    seen.add(entry.id);
    byYear.set(year, [...(byYear.get(year) ?? []), entry]);
  }
  return [...byYear]
    .sort(([a], [b]) => b - a)
    .map(([year, items]) => {
      const ordered = [...items].sort((a, b) => (a.day === b.day ? a.title.localeCompare(b.title) : a.day < b.day ? 1 : -1));
      return {
        year,
        yearsAgo: thisYear - year,
        items: ordered.slice(0, perYear),
        hidden: Math.max(0, ordered.length - perYear),
      };
    });
}
