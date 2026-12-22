import { describe, expect, test } from 'bun:test';
import { isLeapYear, keyOf, localKey, parseKey, shiftDay, targetDays } from './dates';

describe('calendar', () => {
  test('leap years', () => {
    expect([2024, 2000, 2023, 1900].map(isLeapYear)).toEqual([true, true, false, false]);
  });

  test('shiftDay rolls over months and years', () => {
    expect(keyOf(shiftDay({ y: 2025, m: 1, d: 1 }, -1))).toBe('2024-12-31');
    expect(keyOf(shiftDay({ y: 2024, m: 2, d: 28 }, 2))).toBe('2024-03-01');
  });

  test('parseKey accepts only real days', () => {
    expect(parseKey('2024-02-29')).toEqual({ y: 2024, m: 2, d: 29 });
    expect(parseKey('2025-02-29')).toBeNull();
    expect(parseKey('2025-13-01')).toBeNull();
    expect(parseKey('nonsense')).toBeNull();
  });

  test('localKey is the local day, and null for a non-date', () => {
    expect(localKey(new Date(2025, 2, 14, 23, 30).toISOString())).toBe('2025-03-14');
    expect(localKey('not a date')).toBeNull();
  });
});

describe('targetDays', () => {
  const today = { y: 2026, m: 3, d: 14 };

  test('the same day in an earlier year', () => {
    expect(targetDays(today, 2025, 0)).toEqual(['2025-03-14']);
    expect(targetDays(today, 2019, 0)).toEqual(['2019-03-14']);
  });

  test('±3 days across a month boundary', () => {
    expect(targetDays({ y: 2026, m: 3, d: 2 }, 2025, 3)).toEqual([
      '2025-02-27',
      '2025-02-28',
      '2025-03-01',
      '2025-03-02',
      '2025-03-03',
      '2025-03-04',
      '2025-03-05',
    ]);
  });

  test('±3 days across a year boundary reaches into the year before or after', () => {
    expect(targetDays({ y: 2026, m: 1, d: 2 }, 2025, 3)).toEqual([
      '2024-12-30',
      '2024-12-31',
      '2025-01-01',
      '2025-01-02',
      '2025-01-03',
      '2025-01-04',
      '2025-01-05',
    ]);
    expect(targetDays({ y: 2026, m: 12, d: 30 }, 2025, 3)).toContain('2026-01-02');
  });

  test('29 February is read as 28 February in a year without one', () => {
    const leapDay = { y: 2024, m: 2, d: 29 };
    expect(targetDays(leapDay, 2023, 0)).toEqual(['2023-02-28']);
    expect(targetDays(leapDay, 2020, 0)).toEqual(['2020-02-29']);
  });

  test('28 February of a year without a leap day also takes 29 February of a leap year', () => {
    const feb28 = { y: 2026, m: 2, d: 28 };
    expect(targetDays(feb28, 2024, 0)).toEqual(['2024-02-28', '2024-02-29']);
    expect(targetDays(feb28, 2025, 0)).toEqual(['2025-02-28']);
    // In a leap year the 28th is just the 28th: its 29th has its own day.
    expect(targetDays({ y: 2024, m: 2, d: 28 }, 2020, 0)).toEqual(['2020-02-28']);
  });
});
