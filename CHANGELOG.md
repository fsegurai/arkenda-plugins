# Changelog

All notable changes to this repository are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Each plugin also keeps its own `plugins/<id>/CHANGELOG.md`,
whose section of a version goes into that plugin's release notes and the marketplace.

## [Unreleased]

### Added

- **Holiday themes** (`arkenda-holidays` 1.0.0): Christmas, Holy Week, Costa Rica Independence Day and New Year, each in
  light, dark and Contrast More, with matching editor themes.

## [1.0.0] - 2026-12-22

### Added

- **Theme pack** (`arkenda-themes` 1.0.0): Saltmarsh, Terracotta, Tidepool and Orchid Hour, each in light, dark and
  Contrast More, with matching editor themes.
- **Snippet pack** (`arkenda-snippets` 1.0.0): meeting notes, 1:1, weekly review, daily journal, project brief and
  decision record.
- **Table extras** (`table-extras` 1.0.0): sort a Markdown table by the column at the caret, transpose it, and convert
  between CSV or TSV and tables, in place, through the plugin editor API.
- **On this day** (`on-this-day` 1.0.0): a widget with the notes written on today's date in earlier years.
- The release workflow: each new plugin version is built, checked, zipped and signed with the first-party publisher key,
  and published as `<id>-v<version>` with the marketplace import parameters in its notes.
- Per-plugin changelogs, required for every version by `ci:check`.

[1.0.0]: https://github.com/fsegurai/arkenda-plugins/releases/tag/v1.0.0
