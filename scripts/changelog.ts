// A plugin's `CHANGELOG.md`: one `## [<version>] - <YYYY-MM-DD>` section per release, newest first. The release notes
// show the section of the version being released, and the marketplace import takes it as one line of plain text (the
// catalog keeps at most CHANGELOG_MAX characters, and the app shows it as text, never as Markdown).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The catalog's limit for a release's changelog (`CATALOG_CHANGELOG_SCHEMA` in Arkenda). */
export const CHANGELOG_MAX = 2000;

/** The section of `version` in `<dir>/CHANGELOG.md`, without its heading; null when the file or the section is missing. */
export function changelogSection(dir: string, version: string): string | null {
  const file = join(dir, 'CHANGELOG.md');
  if (!existsSync(file)) return null;
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  const heading = new RegExp(`^## \\[${version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\](\\s|$)`);
  const start = lines.findIndex((line) => heading.test(line));
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  const text = (end < 0 ? rest : rest.slice(0, end)).join('\n').trim();
  return text || null;
}

/** The section as one line for the import pipeline's `changelog` parameter: its items joined with "; ". */
export function changelogLine(section: string): string {
  return section
    .split(/\r?\n(?=\s*[-*] )/)
    .map((item) => item.replace(/^\s*[-*]\s+/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('; ');
}
