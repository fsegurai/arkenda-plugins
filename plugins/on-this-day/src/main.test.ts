import { describe, expect, test } from 'bun:test';
import type { Ctx } from './api';
import { allTargetDays, collect, LOOKBACK_YEARS, LOOKUP_CHUNK } from './compute';
import main from './main';
import { DEFAULT_SETTINGS } from './settings';
import type { NoteRef } from './select';
import type { View } from './view';

const today = { y: 2026, m: 3, d: 14 };
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).toISOString();

interface Fake {
  ctx: Ctx;
  views: View[];
  lookups: string[];
  registered: { id: string; places?: string[]; category?: string }[];
}

function fake(recent: NoteRef[], daily: Record<string, string> = {}, options: { storageDenied?: boolean } = {}): Fake {
  const views: View[] = [];
  const lookups: string[] = [];
  const registered: Fake['registered'] = [];
  const ctx: Ctx = {
    notes: { recent: async () => recent, onChange: async () => ({ dispose() {} }) },
    knowledge: {
      resolveLink: async (title) => {
        lookups.push(title);
        const id = daily[title];
        return id ? { noteId: id, title } : null;
      },
    },
    dashboard: {
      registerWidget: async (widget) => {
        registered.push(widget);
        views.push(widget.view);
        return { update: async (view) => void views.push(view), dispose() {} };
      },
    },
    settings: {
      registerFields: async () => {
        if (options.storageDenied) throw Object.assign(new Error('denied'), { code: 'permission-denied' });
        return { dispose() {} };
      },
      values: async () => ({}),
    },
  };
  return { ctx, views, lookups, registered };
}

describe('collect', () => {
  test('exact day: one title lookup per earlier year, none for the current one', async () => {
    const { ctx, lookups } = fake([]);
    await collect(ctx, today, DEFAULT_SETTINGS, () => false);
    expect(lookups).toHaveLength(LOOKBACK_YEARS);
    expect(lookups).toContain('20250314');
    expect(lookups).not.toContain('20260314');
  });

  test('±3 days: lookups go out in groups with a pause between them (the app allows 50 a second)', async () => {
    const { ctx, lookups } = fake([]);
    const pauses: number[] = [];
    await collect(ctx, today, { ...DEFAULT_SETTINGS, radius: 3 }, () => false, async (ms) => void pauses.push(ms));
    expect(lookups).toHaveLength(LOOKBACK_YEARS * 7);
    expect(pauses).toHaveLength(Math.ceil((LOOKBACK_YEARS * 7) / LOOKUP_CHUNK) - 1);
  });

  test('daily notes off makes no title lookup at all', async () => {
    const { ctx, lookups } = fake([]);
    await collect(ctx, today, { ...DEFAULT_SETTINGS, includeDaily: false }, () => false);
    expect(lookups).toEqual([]);
  });

  test('a lookup that names a note whose title is not that date is ignored', async () => {
    const { ctx } = fake([], { '20250314': 'n1' });
    const { ctx: odd } = fake([]);
    odd.knowledge.resolveLink = async () => ({ noteId: 'zz', title: 'Something else' });
    expect((await collect(odd, today, DEFAULT_SETTINGS, () => false)).entries).toEqual([]);
    expect((await collect(ctx, today, DEFAULT_SETTINGS, () => false)).entries).toEqual([
      { id: 'n1', title: '20250314', day: '2025-03-14', daily: true },
    ]);
  });

  test('stops between groups when a newer pass has started', async () => {
    const { ctx, lookups } = fake([]);
    let calls = 0;
    const result = await collect(ctx, today, { ...DEFAULT_SETTINGS, radius: 3 }, () => ++calls > 1, async () => {});
    expect(result.stale).toBe(true);
    expect(lookups.length).toBe(LOOKUP_CHUNK);
  });

  test('the days cover each earlier year only', () => {
    const days = allTargetDays(today, 0);
    expect(days.size).toBe(LOOKBACK_YEARS);
    expect(days.has('2026-03-14')).toBe(false);
    expect(days.has('2011-03-14')).toBe(true);
  });
});

describe('the widget', () => {
  const now = () => new Date(2026, 2, 14, 9);

  test('registers one widget for the dashboard and the Widgets panel, category time', async () => {
    const { ctx, registered } = fake([]);
    await main.activate(ctx, now);
    await main.deactivate();
    expect(registered).toHaveLength(1);
    expect(registered[0]).toMatchObject({ id: 'on-this-day', category: 'time', places: ['dashboard', 'aside'] });
  });

  test('shows the notes of earlier years newest first, and the empty line when there are none', async () => {
    const empty = fake([]);
    await main.activate(empty.ctx, now);
    await main.deactivate();
    expect(empty.views.at(-1)?.blocks).toEqual([
      { kind: 'text', text: 'Nothing written on this day in earlier years.', tone: 'muted' },
    ]);

    const found = fake(
      [
        { id: 'a', title: 'Old trip', createdAt: at(2022, 3, 14) },
        { id: 'b', title: 'Last year', createdAt: at(2025, 3, 14) },
        { id: 'c', title: 'Today', createdAt: at(2026, 3, 14) },
      ],
      { '20240314': 'd' },
    );
    await main.activate(found.ctx, now);
    await main.deactivate();
    const headings = found.views.at(-1)?.blocks.filter((b) => b.kind === 'heading');
    expect(headings).toEqual([
      { kind: 'heading', text: '1 year ago · 2025' },
      { kind: 'heading', text: '2 years ago · 2024' },
      { kind: 'heading', text: '4 years ago · 2022' },
    ]);
  });

  test('runs on its defaults when storage is not granted', async () => {
    const { ctx, views } = fake([{ id: 'b', title: 'Last year', createdAt: at(2025, 3, 14) }], {}, { storageDenied: true });
    await main.activate(ctx, now);
    await main.deactivate();
    expect(views.at(-1)?.blocks[0]).toEqual({ kind: 'heading', text: '1 year ago · 2025' });
  });
});
