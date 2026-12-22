import { describe, expect, test } from 'bun:test';
import { type Entry, groupByYear, matchNotes, type NoteRef } from './select';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).toISOString();
const note = (id: string, title: string, y: number, m: number, d: number): NoteRef => ({ id, title, createdAt: at(y, m, d) });
const options = { includeDaily: true, format: 'YYYYMMDD' } as const;

describe('matchNotes', () => {
  const days = new Set(['2025-03-14', '2024-03-14']);

  test('a note counts for its created day', () => {
    const found = matchNotes([note('a', 'Trip', 2025, 3, 14), note('b', 'Other', 2025, 3, 15)], days, options);
    expect(found).toEqual([{ id: 'a', title: 'Trip', day: '2025-03-14', daily: false }]);
  });

  test('a daily note counts for the day in its title, not the day it was created', () => {
    const found = matchNotes([note('d', '20240314', 2026, 1, 1)], days, options);
    expect(found).toEqual([{ id: 'd', title: '20240314', day: '2024-03-14', daily: true }]);
  });

  test('a daily note created on a matching day but titled for another does not match', () => {
    expect(matchNotes([note('d', '20240101', 2025, 3, 14)], days, options)).toEqual([]);
  });

  test('daily notes off leaves them out entirely', () => {
    const notes = [note('d', '20240314', 2024, 3, 14), note('a', 'Trip', 2024, 3, 14)];
    const found = matchNotes(notes, days, { ...options, includeDaily: false });
    expect(found.map((e) => e.id)).toEqual(['a']);
  });

  test('a note with a bad date is skipped', () => {
    expect(matchNotes([{ id: 'x', title: 'X', createdAt: 'nope' }], days, options)).toEqual([]);
  });
});

describe('groupByYear', () => {
  const entry = (id: string, title: string, day: string): Entry => ({ id, title, day, daily: false });

  test('groups by year, newest year first, with years ago', () => {
    const groups = groupByYear(
      [entry('a', 'A', '2022-03-14'), entry('b', 'B', '2025-03-14'), entry('c', 'C', '2022-03-14'), entry('d', 'D', '2024-03-14')],
      2026,
      5,
    );
    expect(groups.map((g) => [g.year, g.yearsAgo, g.items.map((i) => i.id)])).toEqual([
      [2025, 1, ['b']],
      [2024, 2, ['d']],
      [2022, 4, ['a', 'c']],
    ]);
  });

  test("this year's notes (and later) are excluded", () => {
    const groups = groupByYear([entry('a', 'A', '2026-03-14'), entry('b', 'B', '2026-01-02'), entry('c', 'C', '2025-03-14')], 2026, 5);
    expect(groups.map((g) => g.year)).toEqual([2025]);
  });

  test('within a year the latest day comes first, then title', () => {
    const [group] = groupByYear([entry('a', 'Beta', '2025-03-12'), entry('b', 'Zed', '2025-03-14'), entry('c', 'Alpha', '2025-03-14')], 2026, 5);
    expect(group?.items.map((i) => i.id)).toEqual(['c', 'b', 'a']);
  });

  test('the per-year limit keeps the first and counts the rest as hidden', () => {
    const entries = ['1', '2', '3', '4', '5', '6', '7'].map((id) => entry(id, `T${id}`, '2025-03-14'));
    const [group] = groupByYear(entries, 2026, 5);
    expect(group?.items).toHaveLength(5);
    expect(group?.hidden).toBe(2);
  });

  test('a note found twice is kept once', () => {
    const groups = groupByYear([entry('a', 'A', '2025-03-14'), entry('a', 'A', '2025-03-14')], 2026, 5);
    expect(groups[0]?.items).toHaveLength(1);
  });
});
