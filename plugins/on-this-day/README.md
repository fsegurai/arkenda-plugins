# On this day

A `plugin` with a dashboard widget: the notes you wrote on today's date in earlier years, newest year first. Each note is a link,
under a heading such as `1 year ago · 2025`. It is a worked example of a widget that reads the vault through the app's indexes
instead of reading notes, and of keeping the pure logic apart from the API calls.

- Widget `on-this-day`: category `time`, places `dashboard` and `aside` (the Widgets panel), default `dashboard`.
- Permissions: `notes:read` and `ui:widgets`; `storage` (optional) only for its settings. No network, no `notes:write`.
- When nothing was written on this day, the widget shows `Nothing written on this day in earlier years.`

## Which notes count

- **Daily notes** count for the date in their title (any of Arkenda's daily-note formats; the setting picks yours), whenever they
  were created or changed.
- **Every other note** counts for its `created` date.
- This year's notes never show, only earlier years (the last 15).
- **29 February:** in a year without one it is read as 28 February; and a 28 February of a year without a leap day also takes the
  29 February of a leap year, so a leap-day note comes up once a year.

## Settings

| Setting | Default | What it does |
|---------|---------|--------------|
| Dates to include | This day only | Or this day ± 3 days (the window crosses months and years) |
| Include daily notes | On | Notes titled with a date |
| Daily note title format | `YYYYMMDD` | One of the six formats of Settings ▸ Daily notes |
| Notes per year | 5 | 1 to 20 |

The widget still works if the person does not grant `storage`: it then uses these defaults.

## What the API allows, and how the plugin lives with it

- **Nothing reads a note's body.** There is no query by creation date, so the plugin uses `notes.recent(100)` (no bodies) and
  dates those by `created`: **only the 100 most recently changed notes are looked at for the `created` date**, the most the API
  gives. Older notes are still found when they are daily notes: for each day to look at, `knowledge.resolveLink` asks the app's
  index for the note with that date as its title (15 lookups for an exact day, 105 for ±3 days).
- **Rate limits.** The app allows 50 requests a second; lookups go out 20 at a time with a half-second pause between groups.
  Inside a notes scope limited to chosen notebooks or tags, each lookup is costlier on the app's side.
- **Compute once per day and on change.** One pass at start, one after midnight, one 30 seconds after the last change in the vault
  (`notes.onChange` fires on every edit, so it is debounced) and one when a setting changes. Passes never overlap; a request that
  arrives during one starts a fresh pass after it. The widget is updated only when its view differs.
- **View limits.** A view holds at most 200 nodes: the widget keeps one back for a line that counts the notes it could not show.
- **No `isEmpty`.** A sandboxed widget cannot pass the function that collapses a widget to its title and `emptyHint`, so its
  empty state is a muted line in the view itself.
- **Words and dates.** A third-party plugin has no translations yet, so every string is English, all in `src/strings.ts`. Dates go
  through `Intl` with the language of the runtime, because the sandbox is not told the app's language.

## Layout

```text
package/arkenda-plugin.json   the manifest (the bundle `package/dist/main.js` and its integrity come from `bun run build`)
src/dates.ts      calendar: the days of a year that count as today, 29 February, the window
src/daily.ts      daily-note titles: writing and reading the six formats
src/select.ts     which notes match, and grouping by year with the per-year limit
src/view.ts       the SandboxView, within its limits
src/settings.ts   the settings schema and a tolerant reader
src/compute.ts    the only reads: recent notes and title lookups, paced
src/main.ts       activate: settings, widget, and when to refresh
src/*.test.ts     bun tests; the API is faked in main.test.ts
```

## Build and test

```sh
bun run build        # bundles src/main.ts into package/dist/main.js and writes the manifest's integrity
bun run test         # bun test src
```

From the repository root, `bun run ci:check` builds and checks every plugin as the app does.
