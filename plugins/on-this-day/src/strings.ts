// Every word the widget shows. The plugin API has no translations for a third-party plugin yet (UX guidelines ▸ Words and
// languages), so these are English; when it does, this is the one file to translate. Dates are not here: they go through
// `Intl` with the runtime's language (see `format.ts`).
export const STRINGS = {
  empty: 'Nothing written on this day in earlier years.',
  yearsAgo: (years: number) => (years === 1 ? '1 year ago' : `${years} years ago`),
  yearHeading: (years: number, year: number) => `${STRINGS.yearsAgo(years)} · ${year}`,
  loading: 'Looking through earlier years…',
  untitled: 'Untitled',
  more: (count: number) => (count === 1 ? '1 more note is not shown.' : `${count} more notes are not shown.`),
  settings: {
    window: { label: 'Dates to include', description: 'Only this day, or the three days either side of it as well.' },
    windowExact: 'This day only',
    windowThree: 'This day ± 3 days',
    includeDaily: { label: 'Include daily notes', description: 'Notes whose title is a date count for that date.' },
    dailyFormat: { label: 'Daily note title format', description: "The title format of your daily notes, as in Settings ▸ Daily notes." },
    perYear: { label: 'Notes per year', description: 'The most notes shown under each year.' },
  },
} as const;
