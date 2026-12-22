// Builds the SandboxView: data only, within the app's limits (200 nodes, 120 characters a label).
import type { YearGroup } from './select';
import { STRINGS } from './strings';

export type ViewNode =
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string; tone?: 'muted' | 'strong' }
  | { kind: 'list'; items: ViewNode[] }
  | { kind: 'note'; noteId: string; label: string };

export interface View {
  blocks: ViewNode[];
}

/** `SANDBOX_VIEW_LIMITS` of the app, which refuses a view over them. */
export const MAX_NODES = 200;
export const MAX_LABEL = 120;

export interface Formatters {
  /** A daily note's label: its date, as `Friday, 14 March`. */
  dailyLabel(day: string): string;
  /** A short date, as `14 Mar`, added to a note's title when the window is wider than one day. */
  shortDate(day: string): string;
}

export const clip = (text: string, max = MAX_LABEL): string => (text.length <= max ? text : `${text.slice(0, max - 1)}…`);

export function buildView(groups: readonly YearGroup[], showDate: boolean, format: Formatters): View {
  if (groups.length === 0) return { blocks: [{ kind: 'text', text: STRINGS.empty, tone: 'muted' }] };
  const blocks: ViewNode[] = [];
  // One node is kept back for the "more notes" line.
  let room = MAX_NODES - 1;
  let hidden = 0;
  for (const group of groups) {
    hidden += group.hidden;
    // A year needs its heading, its list and at least one note.
    if (room < 3) {
      hidden += group.items.length;
      continue;
    }
    const shown = group.items.slice(0, room - 2);
    hidden += group.items.length - shown.length;
    room -= 2 + shown.length;
    blocks.push({ kind: 'heading', text: STRINGS.yearHeading(group.yearsAgo, group.year) });
    blocks.push({
      kind: 'list',
      items: shown.map((entry) => {
        const title = entry.title.trim() || STRINGS.untitled;
        const label = entry.daily ? format.dailyLabel(entry.day) : showDate ? `${title} · ${format.shortDate(entry.day)}` : title;
        return { kind: 'note', noteId: entry.id, label: clip(label) };
      }),
    });
  }
  if (hidden > 0) blocks.push({ kind: 'text', text: STRINGS.more(hidden), tone: 'muted' });
  return { blocks };
}
