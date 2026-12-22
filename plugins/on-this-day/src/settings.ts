import { DAILY_FORMATS, DEFAULT_DAILY_FORMAT, type DailyFormat, isDailyFormat } from './daily';
import { STRINGS } from './strings';

export const MAX_PER_YEAR = 20;

/** The settings as the code uses them. */
export interface Settings {
  /** Days either side of today that count (0 or 3). */
  readonly radius: 0 | 3;
  readonly includeDaily: boolean;
  readonly format: DailyFormat;
  readonly perYear: number;
}

export const DEFAULT_SETTINGS: Settings = { radius: 0, includeDaily: true, format: DEFAULT_DAILY_FORMAT, perYear: 5 };

/** The schema `ctx.settings.registerFields` takes (`definePluginSettings` only types it): the app draws the page. */
export const SETTINGS_SCHEMA = {
  version: 1,
  fields: [
    {
      key: 'window',
      type: 'select',
      label: STRINGS.settings.window.label,
      description: STRINGS.settings.window.description,
      options: [
        { value: 'exact', label: STRINGS.settings.windowExact },
        { value: '3', label: STRINGS.settings.windowThree },
      ],
      default: 'exact',
    },
    {
      key: 'include-daily',
      type: 'toggle',
      label: STRINGS.settings.includeDaily.label,
      description: STRINGS.settings.includeDaily.description,
      default: true,
    },
    {
      key: 'daily-format',
      type: 'select',
      label: STRINGS.settings.dailyFormat.label,
      description: STRINGS.settings.dailyFormat.description,
      options: DAILY_FORMATS.map((value) => ({ value, label: value })),
      default: DEFAULT_DAILY_FORMAT,
      visibleWhen: { key: 'include-daily', equals: true },
    },
    {
      key: 'per-year',
      type: 'number',
      label: STRINGS.settings.perYear.label,
      description: STRINGS.settings.perYear.description,
      min: 1,
      max: MAX_PER_YEAR,
      step: 1,
      default: 5,
    },
  ],
} as const;

/** Settings from the stored values, whatever they hold: anything unusable falls back to its default. */
export function readSettings(values: Record<string, unknown> | null | undefined): Settings {
  const raw = values ?? {};
  const perYear = Number(raw['per-year']);
  return {
    radius: raw['window'] === '3' ? 3 : 0,
    includeDaily: typeof raw['include-daily'] === 'boolean' ? raw['include-daily'] : DEFAULT_SETTINGS.includeDaily,
    format: isDailyFormat(raw['daily-format']) ? raw['daily-format'] : DEFAULT_SETTINGS.format,
    perYear:
      Number.isFinite(perYear) && perYear >= 1 ? Math.min(MAX_PER_YEAR, Math.floor(perYear)) : DEFAULT_SETTINGS.perYear,
  };
}
