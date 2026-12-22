// Dates for people, through `Intl` in the runtime's language. A sandboxed plugin is not told the app's language, so this
// follows the language of the environment it runs in.
import { parseKey } from './dates';
import type { Formatters } from './view';

export function runtimeLocale(): string | undefined {
  const nav = (globalThis as { navigator?: { language?: string } }).navigator;
  return nav?.language || undefined;
}

export function makeFormatters(locale: string | undefined = runtimeLocale()): Formatters {
  const daily = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const at = (key: string) => {
    const day = parseKey(key);
    return day ? new Date(Date.UTC(day.y, day.m - 1, day.d)) : null;
  };
  return {
    dailyLabel: (key) => {
      const date = at(key);
      return date ? daily.format(date) : key;
    },
    shortDate: (key) => {
      const date = at(key);
      return date ? short.format(date) : key;
    },
  };
}
