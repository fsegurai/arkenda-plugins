// The notes that fall on today's date in earlier years. Reads only the app's own indexes: the list of recent notes (no
// bodies) and title lookups. Nothing here reads a note's text.
import type { Ctx } from './api';
import { dailyTitle, parseDailyTitle } from './daily';
import { type Ymd, parseKey, targetDays } from './dates';
import { type Entry, matchNotes } from './select';
import type { Settings } from './settings';

/** How many earlier years are looked at. */
export const LOOKBACK_YEARS = 15;
/** The most notes `notes.recent` answers (the app's limit): the only list of notes the API gives. */
export const RECENT_LIMIT = 100;
/** Title lookups sent at once, and the pause between groups: the app allows 50 requests a second on average. */
export const LOOKUP_CHUNK = 20;
export const LOOKUP_PAUSE_MS = 500;

export const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Every day, of every earlier year, that counts as today. */
export function allTargetDays(today: Ymd, radius: number): Set<string> {
  const days = new Set<string>();
  for (let year = today.y - 1; year >= today.y - LOOKBACK_YEARS; year--) {
    for (const day of targetDays(today, year, radius)) days.add(day);
  }
  return days;
}

export interface Collected {
  readonly entries: Entry[];
  /** Whether the pass was cut short because a newer one started. */
  readonly stale: boolean;
}

/**
 * The entries for `today`, from two sources:
 * - the 100 most recently changed notes, dated by `created` (the API has no query by creation date);
 * - daily notes, found by looking up each target day's title, so an old daily note is found however long ago it was
 *   changed.
 */
export async function collect(
  ctx: Pick<Ctx, 'notes' | 'knowledge'>,
  today: Ymd,
  settings: Settings,
  isStale: () => boolean,
  pause: (ms: number) => Promise<void> = sleep,
): Promise<Collected> {
  const days = allTargetDays(today, settings.radius);
  const options = { includeDaily: settings.includeDaily, format: settings.format };
  const entries = matchNotes(await ctx.notes.recent(RECENT_LIMIT), days, options);
  if (settings.includeDaily) {
    const lookups = [...days].filter((day) => (parseKey(day)?.y ?? today.y) < today.y).sort().reverse();
    for (let i = 0; i < lookups.length; i += LOOKUP_CHUNK) {
      if (isStale()) return { entries, stale: true };
      if (i > 0) await pause(LOOKUP_PAUSE_MS);
      const chunk = lookups.slice(i, i + LOOKUP_CHUNK);
      const answers = await Promise.all(
        chunk.map((day) => ctx.knowledge.resolveLink(dailyTitle(day, settings.format) ?? '').catch(() => null)),
      );
      answers.forEach((found, index) => {
        const day = chunk[index];
        // The lookup is by title: keep it only when the note's title really is that day's date.
        if (found && day && parseDailyTitle(found.title, settings.format) === day) {
          entries.push({ id: found.noteId, title: found.title, day, daily: true });
        }
      });
    }
  }
  return { entries, stale: isStale() };
}
