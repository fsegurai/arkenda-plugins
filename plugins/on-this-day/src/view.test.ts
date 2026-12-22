import { describe, expect, test } from 'bun:test';
import { makeFormatters } from './format';
import type { Entry, YearGroup } from './select';
import { buildView, clip, MAX_LABEL, MAX_NODES, type ViewNode } from './view';

const format = makeFormatters('en-US');
const entry = (id: string, title: string, day = '2025-03-14', daily = false): Entry => ({ id, title, day, daily });
const group = (year: number, items: Entry[], hidden = 0): YearGroup => ({ year, yearsAgo: 2026 - year, items, hidden });
const count = (nodes: readonly ViewNode[]): number => nodes.reduce((n, node) => n + 1 + (node.kind === 'list' ? count(node.items) : 0), 0);

describe('buildView', () => {
  test('a year heading and the notes linked under it', () => {
    const view = buildView([group(2025, [entry('a', 'Trip')]), group(2023, [entry('b', 'Move', '2023-03-14')])], false, format);
    expect(view.blocks).toEqual([
      { kind: 'heading', text: '1 year ago · 2025' },
      { kind: 'list', items: [{ kind: 'note', noteId: 'a', label: 'Trip' }] },
      { kind: 'heading', text: '3 years ago · 2023' },
      { kind: 'list', items: [{ kind: 'note', noteId: 'b', label: 'Move' }] },
    ]);
  });

  test('nothing to show is the muted empty line', () => {
    expect(buildView([], false, format).blocks).toEqual([
      { kind: 'text', text: 'Nothing written on this day in earlier years.', tone: 'muted' },
    ]);
  });

  test('a daily note shows its date; a wider window adds the date to other notes', () => {
    const view = buildView([group(2025, [entry('d', '20250314', '2025-03-14', true), entry('a', 'Trip', '2025-03-12')])], true, format);
    const list = view.blocks[1];
    expect(list).toEqual({
      kind: 'list',
      items: [
        { kind: 'note', noteId: 'd', label: 'Friday, March 14' },
        { kind: 'note', noteId: 'a', label: 'Trip · Mar 12' },
      ],
    });
  });

  test('a blank title is Untitled, a long one is clipped to the label limit', () => {
    const view = buildView([group(2025, [entry('a', '  '), entry('b', 'x'.repeat(300))])], false, format);
    const items = (view.blocks[1] as { items: { label: string }[] }).items;
    expect(items[0]?.label).toBe('Untitled');
    expect(items[1]?.label).toHaveLength(MAX_LABEL);
    expect(clip('short')).toBe('short');
  });

  test('hidden notes are told in one muted line', () => {
    const view = buildView([group(2025, [entry('a', 'A')], 3)], false, format);
    expect(view.blocks.at(-1)).toEqual({ kind: 'text', text: '3 more notes are not shown.', tone: 'muted' });
  });

  test('never more than the 200 nodes the app accepts, and what is cut is counted', () => {
    const groups = Array.from({ length: 15 }, (_, i) =>
      group(2025 - i, Array.from({ length: 20 }, (_, j) => entry(`n${i}-${j}`, `Note ${j}`))),
    );
    const view = buildView(groups, false, format);
    expect(count(view.blocks)).toBeLessThanOrEqual(MAX_NODES);
    const shown = view.blocks.reduce((n, b) => n + (b.kind === 'list' ? b.items.length : 0), 0);
    const last = view.blocks.at(-1);
    expect(last?.kind).toBe('text');
    expect((last as { text: string }).text).toBe(`${300 - shown} more notes are not shown.`);
  });
});
